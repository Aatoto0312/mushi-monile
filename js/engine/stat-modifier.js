(function (global) {
  'use strict';

  // 汎用ステータス修飾(AP/HP 一時修飾)と 強化カード(attachment)基盤。
  //
  // カード名分岐はせず、スキル/効果の metadata と修飾オブジェクトから汎用的に判断する。
  //
  // ## statModifier (一時的な AP/HP 修飾)
  //   形: { id, sourceInstanceId, stat:'AP'|'HP', amount, createdTurn, startTurn, endTurn }
  //   - 有効条件: startTurn <= state.turnNumber <= endTurn
  //   - expiresAt を文字列でなく startTurn/endTurn のターン窓で表すことで、
  //     「今ターン限り」(飛蝗の凶相)も「次のターン」(くさいツノ)も区別できる。
  //
  // ## attachment (強化カード)
  //   - 強化カードの CardInstance を対象虫.attachments に保持する。
  //   - 対象虫が FIELD を離れたら、紐付く強化カードを所有者の DISCARD へ移動する。

  // 有効な statModifier の量(stat === 'AP'|'HP')を合算する。
  function getStatModifierTotal(state, instance, stat, skill) {
    var arr = instance.statModifiers || [];
    var total = 0;
    for (var i = 0; i < arr.length; i++) {
      var m = arr[i];
      if (m.stat !== stat) { continue; }
      if (stat === 'AP' && m.growthSkill && (!skill || m.growthSkill !== skill.id)) continue;
      if (!isStatModifierActive(state, m)) { continue; }
      total += (m.amount || 0);
    }
    return total;
  }

  function isStatModifierActive(state, m) {
    if (m.startTurn != null && state.turnNumber < m.startTurn) { return false; }
    if (m.endTurn != null && state.turnNumber > m.endTurn) { return false; }
    return true;
  }

  function getContinuousStatTotal(state, instance, stat) {
    if (!state || !state.playerOrder || typeof state.player !== 'function' || !global.getCardDefinition) { return 0; }
    var controllerId = null;
    state.playerOrder.some(function(pid){if(state.player(pid).field.indexOf(instance)!==-1){controllerId=pid;return true;}return false;});
    if (!controllerId) { controllerId=instance.ownerId; }
    if(global.areInsectKeywordSkillsSuppressed&&global.areInsectKeywordSkillsSuppressed(state,instance)){return 0;}
    var player=state.player(controllerId),def=global.getInstanceDefinition(instance),total=0;
    (def&&def.continuousStatModifiers||[]).forEach(function(rule){
      if((rule.stats||[]).indexOf(stat)===-1){return;}
      if(rule.type==='OWN_TERRITORY_COUNT'){total+=player.territory.length*rule.multiplier;}
      if(rule.type==='SOLE_VISIBLE_OWN_INSECT'&&player.field.filter(function(c){return !c.faceDown;}).length===1){total+=rule.amount;}
      if(rule.type==='RUNTIME_COUNTER'){total+=(instance.runtimeFlags&&instance.runtimeFlags[rule.flag])||0;}
      if(rule.type==='OWN_FACE_DOWN_FOOD_COUNT'){total+=player.food.filter(function(card){return card.faceDown;}).length*rule.multiplier;}
      if(rule.type==='OWN_FACE_DOWN_DISCARD_COUNT'){total+=player.discard.filter(function(card){return card.faceDown;}).length*rule.multiplier;}
      if(rule.type==='OWN_FACE_UP_FOOD_FAMILY_COUNT'){
        total+=player.food.filter(function(card){
          if(card.faceDown){return false;}
          var foodDef=global.getInstanceDefinition(card);
          return foodDef&&foodDef.type==='INSECT'&&(foodDef.tags||[]).some(function(tag){return tag===rule.familySuffix||tag.endsWith(rule.familySuffix);});
        }).length*rule.multiplier;
      }
      if(rule.type==='OWN_FACE_UP_FOOD_ALL_COLORS'){
        var colors={};player.food.forEach(function(card){if(!card.faceDown){var foodDef=global.getInstanceDefinition(card);if(foodDef){colors[global.getEffectiveColor?global.getEffectiveColor(card,state):foodDef.color]=true;}}});
        if((rule.colors||[]).every(function(color){return colors[color];})){total+=rule.amount;}
      }
      if(rule.type==='OWN_FOOD_MINIMUM'&&player.food.length>=rule.minimum){total+=rule.amount;}
      if(rule.type==='HAS_ATTACHMENT'&&(instance.attachments||[]).length>0){total+=rule.amount;}
      if(rule.type==='OWN_FIELD_CARD_ID'&&player.field.some(function(card){return !card.faceDown&&card.cardId===rule.cardId;})){total+=rule.amount;}
      if(rule.type==='OWN_DISCARD_COLORS'){
        var present={};player.discard.forEach(function(card){var discarded=!card.faceDown&&global.getInstanceDefinition(card);if(discarded){present[discarded.color]=true;}});
        if((rule.colors||[]).every(function(color){return present[color];})){total+=rule.amount;}
      }
    });
    return total;
  }

  // Face-down discard cards are absent for rule queries. Never inspect their
  // identity, even when a filter could otherwise be decided from metadata.
  function countVisibleDiscardCards(state, playerId, filter) {
    filter = filter || {};
    return state.player(playerId).discard.filter(function (card) {
      if (card.faceDown) return false;
      var def = global.getInstanceDefinition(card);
      if (!def || (filter.cardType && def.type !== filter.cardType)) return false;
      if (filter.color && def.color !== filter.color) return false;
      var suppressed = global.areInsectKeywordSkillsSuppressed && global.areInsectKeywordSkillsSuppressed(state, card);
      if (filter.traitName && (suppressed || !(def.passiveAbilities || []).some(function (trait) { return trait.name === filter.traitName; }))) return false;
      if (filter.skillNameIncludes) {
        var names = (def.skills || []).filter(function (skill) { return skill.timing === 'ATTACK' || !suppressed; });
        if (!suppressed) names = names.concat(def.passiveAbilities || []);
        if (!names.some(function (skill) { return (skill.name || '').indexOf(filter.skillNameIncludes) !== -1; })) return false;
      }
      return true;
    }).length;
  }

  // 有効な AP 修飾を合算した総AP量を返す。
  // baseAp は通常、技の baseAp。攻撃のたびに再計算される。
  function activeFieldFamilyGuard(state, host) {
    var def = global.getInstanceDefinition(host);
    var rule = def && def.fieldFamilyGuard;
    if (!rule || host.zone !== 'FIELD' || host.faceDown || global.areInsectKeywordSkillsSuppressed(state,host)) return null;
    return state.player(host.controllerId || host.ownerId).field.some(function(ally) {
      var allyDef = !ally.faceDown && global.getInstanceDefinition(ally);
      return allyDef && allyDef.type === 'INSECT' && allyDef.tags.includes(rule.family);
    }) ? rule : null;
  }

  function refreshFieldFamilyGuards(state) {
    var lethal = [];
    state.playerOrder.forEach(function(pid) {
      state.player(pid).field.forEach(function(host) {
        var def = global.getInstanceDefinition(host);
        if (!def || !def.fieldFamilyGuard || host.faceDown) return;
        var rule = activeFieldFamilyGuard(state,host);
        var bonus = rule ? rule.amount : 0;
        var previous = host.runtimeFlags.fieldFamilyHp || 0;
        host.runtimeFlags.fieldFamilyHp = bonus;
        host.currentHp += bonus - previous;
        if (bonus < previous && host.currentHp <= 0) lethal.push(host);
      });
    });
    global.queueConditionalHpChecks(state,lethal);
  }

  function attachmentStatAmount(state, host, effect) {
    if (state && effect.foodThreshold &&
        state.player(host.controllerId || host.ownerId).food.length >= effect.foodThreshold.minimum) {
      return effect.foodThreshold.amount;
    }
    return effect.amount || 0;
  }

  // Track each live source independently. Copies use the amount sampled on attachment.
  function snapshotFoodAttachmentHp(state) {
    var snapshots = [];
    state.playerOrder.forEach(function(pid) {
      state.player(pid).field.forEach(function(host) {
        (host.attachments || []).forEach(function(attachment) {
          var def = global.getCardDefinition(attachment.cardId);
          var effect = def && def.enhancementEffects.find(function(e){ return e.stat === 'HP' && e.foodThreshold; });
          if (effect) snapshots.push({host:host, attachment:attachment, effect:effect, amount:attachmentStatAmount(state,host,effect)});
        });
      });
    });
    return snapshots;
  }

  function refreshFoodAttachmentHp(state, snapshots) {
    var lethal = [];
    snapshots.forEach(function(item) {
      var host = item.host;
      if (host.zone !== 'FIELD' || !host.attachments.includes(item.attachment)) return;
      var difference = attachmentStatAmount(state,host,item.effect) - item.amount;
      host.currentHp += difference * (global.getInstanceDefinition(host).attachmentStatMultiplier || 1);
      if (difference < 0 && host.currentHp <= 0 && !lethal.includes(host)) lethal.push(host);
    });
    global.queueConditionalHpChecks(state,lethal);
  }

  function getEffectiveAP(state, instance, baseAp, skill) {
    if (skill && skill.dynamicAp) {
      var rule = skill.dynamicAp;
      // "Own" zones belong to the current controller. Capture does not
      // change ownership; field membership remains authoritative after restore.
      var controllerId = instance.controllerId || instance.ownerId;
      state.playerOrder.some(function (playerId) {
        if (state.player(playerId).field.some(function (card) { return card.instanceId === instance.instanceId; })) {
          controllerId = playerId;
          return true;
        }
        return false;
      });
      var player = state.player(controllerId);
      if (rule.type === 'FOOD_COLOR_COUNT') {
        baseAp = player.food.filter(function (card) {
          var def = global.getInstanceDefinition(card);
          var color = global.getEffectiveColor ? global.getEffectiveColor(card,state) : def && def.color;
          return !card.faceDown && def && color === rule.color;
        }).length * rule.multiplier;
      } else if (rule.type === 'FILTERED_DISCARD_COUNT') {
        baseAp = countVisibleDiscardCards(state, controllerId, rule.filter) * rule.multiplier;
      } else if (rule.type === 'DISCARD_COUNT') {
        baseAp = player.discard.filter(function(card){return !card.faceDown;}).length * rule.multiplier;
      } else if (rule.type === 'OWN_FIELD_COUNT') {
        baseAp = player.field.filter(function (card) { return !card.faceDown; }).length * rule.multiplier;
      } else if (rule.type === 'OWN_FIELD_COLOR_COUNT') {
        baseAp = player.field.filter(function (card) {
          var def = !card.faceDown && global.getInstanceDefinition(card);
          return def && def.color === rule.color;
        }).length * rule.multiplier;
      } else if(rule.type==='OWN_FIELD_FAMILY_SUFFIX_COUNT'){
        baseAp=player.field.filter(function(card){var def=!card.faceDown&&global.getInstanceDefinition(card);return def&&(def.tags||[]).some(function(tag){return tag.slice(-rule.familySuffix.length)===rule.familySuffix;});}).length*rule.multiplier;
      } else if (rule.type === 'PARTNER_PRESENT') {
        baseAp = rule.base + (player.field.some(function (card) {
          return !card.faceDown && card.cardId === rule.cardId;
        }) ? rule.bonus : 0);
      }
    }
    var guard = activeFieldFamilyGuard(state,instance);
    var total = (guard ? guard.amount : 0) + (baseAp || 0) + getStatModifierTotal(state, instance, 'AP', skill) + getContinuousStatTotal(state,instance,'AP');
    var attachments = instance.attachments || [];
    var hostDefinition=global.getCardDefinition?global.getInstanceDefinition(instance):null;
    var attachmentMultiplier=hostDefinition&&hostDefinition.attachmentStatMultiplier||1;
    for (var i = 0; i < attachments.length; i++) {
      var def = global.getCardDefinition ? global.getCardDefinition(attachments[i].cardId) : null;
      var effects = def && def.enhancementEffects ? def.enhancementEffects : [];
      for (var j = 0; j < effects.length; j++) {
        if (effects[j] && effects[j].stat === 'AP') {
          total += attachmentStatAmount(state, instance, effects[j])*attachmentMultiplier;
        }
      }
      (attachments[i].runtimeFlags && attachments[i].runtimeFlags.copiedStatEffects || []).forEach(function(effect){if(effect.stat==='AP'){total+=(effect.amount||0)*attachmentMultiplier;}});
    }
    return total;
  }

  // 虫の現在の最大HPを返す。
  // baseHp + 既存 hpBonus 修飾 + 紐付く強化カードの HP 修飾 を合算する。
  function calculateMaxHp(instance, state) {
    var base = instance.baseHp != null ? instance.baseHp : 0;
    if (instance.attachments && instance.attachments.length) {
      var printed=global.getCardDefinition(instance.cardId), effective=global.getInstanceDefinition(instance);
      if(printed && effective!==printed)base+=effective.baseHp-printed.baseHp;
    }
    var hpBonus = (instance.modifiers && instance.modifiers.hpBonus) || 0;
    var sum = base + hpBonus + (instance.runtimeFlags && instance.runtimeFlags.fieldFamilyHp || 0) + (state ? getStatModifierTotal(state, instance, 'HP') + getContinuousStatTotal(state,instance,'HP') : 0);
    // 紐付く強化カードの HP 修飾
    var attachments = instance.attachments || [];
    var hostDefinition=global.getCardDefinition?global.getInstanceDefinition(instance):null;
    var attachmentMultiplier=hostDefinition&&hostDefinition.attachmentStatMultiplier||1;
    for (var i = 0; i < attachments.length; i++) {
      var att = attachments[i];
      var def = global.getCardDefinition ? global.getCardDefinition(att.cardId) : null;
      if (!def || !def.enhancementEffects) { continue; }
      for (var j = 0; j < def.enhancementEffects.length; j++) {
        var e = def.enhancementEffects[j];
        if (e && e.stat === 'HP') {
          sum += attachmentStatAmount(state, instance, e)*attachmentMultiplier;
        }
      }
      (att.runtimeFlags && att.runtimeFlags.copiedStatEffects || []).forEach(function(effect){if(effect.stat==='HP'){sum+=(effect.amount||0)*attachmentMultiplier;}});
    }
    return sum;
  }

  // statModifier を追加する。turnNumber から startTurn/endTurn を解決。
  // options: { startOffset, endOffset } ターン番号からの相対オフセット。
  function addStatModifier(state, instance, mod) {
    mod = mod || {};
    var startTurn = mod.startTurn;
    var endTurn = mod.endTurn;
    if (startTurn == null) { startTurn = state.turnNumber + (mod.startOffset || 0); }
    if (mod.duration === 'FIELD_STAY') {
      endTurn = null;
    } else if (endTurn == null) {
      endTurn = (mod.endOffset != null)
        ? state.turnNumber + mod.endOffset
        : startTurn;
    }
    var entry = {
      id: mod.id != null ? mod.id : ('statmod-' + (instance.statModifiers ? instance.statModifiers.length : 0)),
      sourceInstanceId: mod.sourceInstanceId || null,
      stat: mod.stat,
      amount: mod.amount,
      createdTurn: state.turnNumber,
      startTurn: startTurn,
      endTurn: endTurn
    };
    if (!instance.statModifiers) { instance.statModifiers = []; }
    instance.statModifiers.push(entry);
    if(global.emitBattleEvent&&instance.zone==='FIELD'&&!instance.faceDown)global.emitBattleEvent(state,'STAT_CHANGE',{sourceInstanceId:entry.sourceInstanceId,targetInstanceId:instance.instanceId,stat:entry.stat,amount:entry.amount});
    if (entry.stat === 'HP' && isStatModifierActive(state, entry) && instance.currentHp != null) {
      instance.currentHp += entry.amount || 0;
    }
    return entry;
  }

  // 期限切れ・無効な statModifier を掃除し、場を離れて不要になった修飾を除去する。
  // clearAll: true なら全 statModifier を消す(場を離れた時用)。
  function pruneStatModifiers(state, instance, clearAll) {
    if (!instance.statModifiers) { return; }
    instance.statModifiers = instance.statModifiers.filter(function (m) {
      if (clearAll) { return false; }
      // Not active yet is different from expired: next-own-turn effects must
      // survive the intervening opponent turn. Activation is checked on read.
      return m.endTurn == null || state.turnNumber <= m.endTurn;
    });
  }

  // 対象虫に紐付く強化カードをすべて所有者の DISCARD へ移動する。
  // 対象虫が FIELD を離れる際に呼ばれる。
  function discardAllAttachments(state, instance, options) {
    options = options || {};
    var attachments = instance.attachments || [];
    instance.attachments = [];
    for (var i = 0; i < attachments.length; i++) {
      var att = attachments[i];
      att.zone = global.ZONES.DISCARD;
      var owner = null;
      for (var p = 0; p < state.playerOrder.length; p++) {
        var pid = state.playerOrder[p];
        if (pid === att.ownerId) { owner = state.player(pid); break; }
      }
      if (owner) {
        owner.discard.push(att);
      }
      if (!options.deferDestruction && global.resolveAttachmentDiscarded) {
        global.resolveAttachmentDiscarded(state, att);
      }
    }
  }

  global.activeFieldFamilyGuard = activeFieldFamilyGuard;
  global.refreshFieldFamilyGuards = refreshFieldFamilyGuards;
  global.attachmentStatAmount = attachmentStatAmount;
  global.snapshotFoodAttachmentHp = snapshotFoodAttachmentHp;
  global.refreshFoodAttachmentHp = refreshFoodAttachmentHp;
  global.countVisibleDiscardCards = countVisibleDiscardCards;
  global.getStatModifierTotal = getStatModifierTotal;
  global.getEffectiveAP = getEffectiveAP;
  global.calculateMaxHp = calculateMaxHp;
  global.addStatModifier = addStatModifier;
  global.pruneStatModifiers = pruneStatModifiers;
  global.discardAllAttachments = discardAllAttachments;

})(typeof window !== 'undefined' ? window : globalThis);
