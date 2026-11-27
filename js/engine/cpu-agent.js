(function (global) {
  'use strict';

  // 蟲神器 CPU対戦エージェント v0.1
  //
  // ルール違反・フリーズ・停止を起こさず、既存のゲームエンジンAPIのみを呼び出して
  // 1行動ずつ合法手を決定しターンを進行する。

  function CpuAgent(playerId, options) {
    this.playerId = playerId;
    this.options = options || {};
    this.rng = this.options.rng || Math.random;
    this.maxActionsPerTurn = this.options.maxActionsPerTurn || 50;
  }

  // pendingEffect (選択待ち) が発生しているか確認し、解決行動を返す
  CpuAgent.prototype.getPendingAction = function (state) {
    var pending = global.getPendingEffect(state);
    if (!pending || pending.playerId !== this.playerId) {
      return null;
    }

    var batchEnhancementStatus=global.getPendingBatchEnhancementStatus&&global.getPendingBatchEnhancementStatus(state);
    if(batchEnhancementStatus){
      if(!batchEnhancementStatus.canContinue)return {type:'CANCEL_CARD_USE'};
      var batchCombination=(batchEnhancementStatus.allowedCombinations||[])[0];
      return {type:'RESOLVE_CARD_SELECTION',instanceIds:batchCombination?batchCombination.slice():batchEnhancementStatus.candidateIds.slice(0,pending.exactSelections||pending.maxSelections||1)};
    }
    var paymentStatus=global.getPendingEnhancementPaymentStatus&&global.getPendingEnhancementPaymentStatus(state);
    if(paymentStatus&&!paymentStatus.canContinue)return {type:'CANCEL_CARD_PAYMENT'};
    if(paymentStatus&&pending.type==='CARD_SELECTION')return {type:'RESOLVE_CARD_SELECTION',instanceIds:paymentStatus.candidateIds.slice(0,pending.exactSelections)};
    if (pending.type === 'TERRITORY_DRAW_SELECTION') {
      if (!pending.options || pending.options.length === 0) return null;
      var idx = Math.floor(this.rng() * pending.options.length);
      var selectedInstanceId = pending.options[idx];
      return {
        type: 'RESOLVE_TERRITORY_SELECTION',
        instanceId: selectedInstanceId
      };
    }

    if (pending.type === 'TERRITORY_DRAW_CHOICE') {
      var choice = 'TAKE_TO_HAND';
      if (pending.options && pending.options.indexOf('USE_TOBIDASU') !== -1) {
        choice = 'USE_TOBIDASU';
      }
      return {
        type: 'RESOLVE_TERRITORY_CHOICE',
        choice: choice
      };
    }

    if (pending.type === 'DISCARD_INSECT_SELECTION') {
      if (!pending.options || pending.options.length === 0) return null;
      var discardIdx = Math.floor(this.rng() * pending.options.length);
      return { type: 'RESOLVE_DISCARD_INSECT_SELECTION', instanceId: pending.options[discardIdx] };
    }

    if (pending.type === 'SPELL_TARGET_SELECTION') {
      if (!pending.options || pending.options.length === 0) return null;
      var spellTargetIdx = Math.floor(this.rng() * pending.options.length);
      return { type: 'RESOLVE_SPELL_TARGET_SELECTION', instanceId: pending.options[spellTargetIdx] };
    }
    if (pending.type === 'CHOICE_SELECTION') {
      if(!pending.options.length)return null;
      var choice=pending.selectionPurpose==='VARIABLE_COST_PAYMENT'?pending.options[pending.options.length-1]:pending.options[0];
      return { type: 'RESOLVE_CHOICE_SELECTION', value: choice.value };
    }
    if (pending.type === 'CARD_SELECTION') {
      var attackCostStatus = global.getPendingAttackCostStatus && global.getPendingAttackCostStatus(state);
      if (attackCostStatus) { return attackCostStatus.canContinue ? {type:'RESOLVE_CARD_SELECTION',instanceIds:attackCostStatus.candidateIds.slice(0,pending.exactSelections||pending.minSelections)} : {type:'CANCEL_PENDING_ATTACK_COST'}; }
      var fieldAbilityCandidates = global.getPendingFieldAbilityCandidates && global.getPendingFieldAbilityCandidates(state, pending);
      if (fieldAbilityCandidates) { return {type:'RESOLVE_CARD_SELECTION',instanceIds:fieldAbilityCandidates.slice(0,1)}; }
      if (!pending.options || pending.options.length < pending.minSelections) return null;
      var count = pending.exactSelections != null ? pending.exactSelections : pending.maxSelections;
      var entryConstraints=global.getPendingEntrySelectionConstraints&&global.getPendingEntrySelectionConstraints(state,pending);
      var currentOptions=entryConstraints?entryConstraints.options:pending.options;
      var selected=pending.hiddenSelection?[pending.options[Math.floor(this.rng()*pending.options.length)]]:
        ((pending.selectionGroups&&pending.selectionGroups.length)?pending.selectionGroups.map(function(group){return group[0];}):currentOptions.slice(0,count));
      if (pending.allowedCombinations && pending.allowedCombinations.length) { var legalCombination=pending.allowedCombinations.find(function(group){return group.every(function(id){return currentOptions.indexOf(id)!==-1;});});if(!legalCombination)return null;selected=legalCombination.slice(); }
      if(pending.selectionPartitions&&pending.selectionPartitions.length){var partition=pending.selectionPartitions.find(function(group){return group.length>=pending.minSelections;});if(!partition)return null;selected=partition.slice(0,count);}
      var uniqueGroups=entryConstraints?entryConstraints.atMostOneGroups:pending.selectionAtMostOneGroups;
      if(uniqueGroups&&uniqueGroups.length){selected=uniqueGroups.filter(function(group){return group.length;}).map(function(group){return group[0];});}
      if(selected.length&&pending.firstSelectionOptions&&pending.firstSelectionOptions.indexOf(selected[0])===-1){var first=currentOptions.find(function(id){return pending.firstSelectionOptions.indexOf(id)!==-1;});if(!first)return null;selected=[first].concat(selected.filter(function(id){return id!==first;}));}
      return { type:'RESOLVE_CARD_SELECTION', instanceIds:selected.slice(0,count) };
    }

    return null;
  };

  // メインフェイズ中に次に実行する1つの行動を決定する
  CpuAgent.prototype.decideMainPhaseAction = function (state) {
    var player = state.player(this.playerId);
    var self = this;

    // Activated effects use Engine legality and own-hand candidates, before
    // spending generated cost on an ordinary summon of the same insect.
    var fieldAbilityAction = null;
    player.field.some(function(source) {
      var actions = global.getFieldAbilityActions ? global.getFieldAbilityActions(state, self.playerId, source.instanceId) : [];
      if (!actions.length) { return false; }
      fieldAbilityAction = {type:'ACTIVATE_FIELD_ABILITY',sourceInstanceId:source.instanceId,abilityIndex:actions[0].abilityIndex};
      return true;
    });
    if (fieldAbilityAction) { return fieldAbilityAction; }
    var discardAction = global.getDiscardAbilityActions(state, this.playerId)[0];
    if (discardAction) return {type: 'ACTIVATE_DISCARD_ABILITY', sourceInstanceId: discardAction.source,
      abilityIndex: discardAction.abilityIndex};

    // A. 召喚可能な虫を探す (availableCost 以下のコスト)
    var playableInsects = player.hand.filter(function (inst) {
      var def = global.getCardDefinition(inst.cardId);
      if (!def || def.type !== global.CardTypes.INSECT) return false;
      if (!def.isPlayable()) return false;
      return global.getAvailableSummonMethods(state,self.playerId,inst.instanceId).length > 0;
    });

    if (playableInsects.length > 0) {
      var chosenInsect = playableInsects[Math.floor(this.rng() * playableInsects.length)];
      return {
        type: 'SUMMON',
        instanceId: chosenInsect.instanceId,
        alternative: !global.getAvailableSummonMethods(state,self.playerId,chosenInsect.instanceId).some(function(method){return method.type==='NORMAL';})
      };
    }

    // B. 使用可能な術を探す
    var playableSpells = player.hand.filter(function (inst) {
      var def = global.getCardDefinition(inst.cardId);
      if (!def || def.type !== global.CardTypes.SPELL) return false;
      if (!def.isPlayable()) return false;
      var effectiveCost=global.getEffectiveCardCost(state,self.playerId,def);
      var territoryAlternative=(def.cardEffects||[]).filter(function(effect){return effect.type==='ALTERNATIVE_TERRITORY_COST';})[0];
      if (player.availableCost < effectiveCost && !(territoryAlternative&&player.territory.length>=(territoryAlternative.count||0))) return false;

      // 対象指定をCPUが安全に解決できないDEAL_DAMAGE_TO_TARGETは除外。
      // 各効果のtargetが OPPONENT_FIELD_INSECT で、かつ相手場に表向きの対象が
      // 存在する場合のみ使用可能とする(それ以外は必ず例外を起こすため候補から外す)。
      var effects = def.cardEffects || [];
      if (effects.some(function(effect) {
        var selection = global.getComplexSpellSelection(state, self.playerId, inst.instanceId, effect);
        return selection && (selection.options.length < (selection.exactSelections != null ? selection.exactSelections : selection.minSelections != null ? selection.minSelections : 1) ||
          (selection.groups && selection.groups.some(function(group) { return !group.length; })));
      })) { return false; }
      if (effects.some(function (effect) { return effect && effect.requiresTarget; }) &&
          !global.getSpellTargetCandidates(state, self.playerId, inst.instanceId).length) { return false; }
      var dmgEffects = effects.filter(function (eff) {
        return eff && eff.type === 'DEAL_DAMAGE_TO_TARGET';
      });
      for (var di = 0; di < dmgEffects.length; di++) {
        var dmgEff = dmgEffects[di];
        if (dmgEff.target !== 'OPPONENT_FIELD_INSECT') return false;
        var oppId = state.opponentOf(self.playerId);
        var oppField = state.player(oppId).field.filter(function (c) { return !c.faceDown; });
        if (oppField.length === 0) return false;
      }
      return true;
    });

    if (playableSpells.length > 0) {
      var chosenSpell = playableSpells[Math.floor(this.rng() * playableSpells.length)];
      var spellTargets = global.getSpellTargetCandidates(state, self.playerId, chosenSpell.instanceId);
      return {
        type: 'USE_SPELL',
        instanceId: chosenSpell.instanceId,
        targetInstanceId: spellTargets.length ? spellTargets[Math.floor(this.rng() * spellTargets.length)].instanceId : null
      };
    }

    // C. 使用可能な強化カードを探す
    var playableEnhancements = player.hand.filter(function (inst) {
      var def = global.getCardDefinition(inst.cardId);
      if (!def || def.type !== global.CardTypes.ENHANCEMENT) return false;
      if (!def.isPlayable()) return false;
      // COLOR_OVERRIDE系はCPUが色選択を安全に行えないため除外
      var enhEffects = def.enhancementEffects || [];
      if (enhEffects.some(function (eff) { return eff && eff.type === 'COLOR_OVERRIDE'; })) {
        return false;
      }
      // 自分の場に表向きの虫がいるか
      var validTargets = global.getEnhancementTargetCandidates(state, self.playerId, inst.instanceId);
      return validTargets.some(function (target) {
        return player.availableCost >= global.getEffectiveCardCost(state, self.playerId, def, { targetInstanceId: target.instanceId });
      });
    });

    if (playableEnhancements.length > 0) {
      var chosenEnh = playableEnhancements[Math.floor(this.rng() * playableEnhancements.length)];
      var chosenEnhDef = global.getCardDefinition(chosenEnh.cardId);
      var validTargets = global.getEnhancementTargetCandidates(state, self.playerId, chosenEnh.instanceId).filter(function (target) {
        return player.availableCost >= global.getEffectiveCardCost(state, self.playerId, chosenEnhDef, { targetInstanceId: target.instanceId });
      });
      var targetInsect = validTargets[Math.floor(this.rng() * validTargets.length)];
      return {
        type: 'USE_ENHANCEMENT',
        instanceId: chosenEnh.instanceId,
        targetInstanceId: targetInsect.instanceId
      };
    }

    // D. 攻撃可能な自分の虫を探す
    var attackerCandidates = player.field.filter(function (inst) {
      if (inst.faceDown) return false;
      // Engine legality also permits a remaining continuous attack.
      var legalTargets = global.getLegalAttackTargets(state, inst.instanceId);
      if (legalTargets.length === 0) return false;
      var def = global.getCardDefinition(inst.cardId);
      var skills = def ? (global.getEffectiveAttackSkills ? global.getEffectiveAttackSkills(state, inst) : def.skills || []).filter(function (skill) {
        if (skill.timing !== 'ATTACK') return false;
        if (!global.getLegalAttackTargets(state, inst.instanceId, skill.id).length) return false;
        return global.canPaySkillAdditionalCosts ? global.canPaySkillAdditionalCosts(state,inst.instanceId,skill) : (!global.skillRequiresSacrifice(skill) || global.getSacrificeCandidates(state, inst.instanceId).length > 0);
      }) : [];
      return skills.length > 0;
    });

    if (attackerCandidates.length > 0) {
      var chosenAttacker = attackerCandidates[Math.floor(this.rng() * attackerCandidates.length)];
      var def = global.getCardDefinition(chosenAttacker.cardId);
      var attackSkills = def ? (global.getEffectiveAttackSkills ? global.getEffectiveAttackSkills(state, chosenAttacker) : def.skills || []).filter(function(s) {
        if (s.timing !== 'ATTACK') return false;
        if (!global.getLegalAttackTargets(state, chosenAttacker.instanceId, s.id).length) return false;
        return global.canPaySkillAdditionalCosts ? global.canPaySkillAdditionalCosts(state,chosenAttacker.instanceId,s) : (!global.skillRequiresSacrifice(s) || global.getSacrificeCandidates(state, chosenAttacker.instanceId).length > 0);
      }) : [];
      var chosenSkill = attackSkills.length > 0 ? attackSkills[Math.floor(this.rng() * attackSkills.length)] : null;
      var skillId = chosenSkill ? chosenSkill.id : null;
      var targets = global.getLegalAttackTargets(state, chosenAttacker.instanceId, skillId);
      var chosenTarget = targets[Math.floor(this.rng() * targets.length)];
      var sacrificeId = null;
      if (chosenSkill && global.skillRequiresSacrifice(chosenSkill)) {
        var sacrificeCandidates = global.getSacrificeCandidates(state, chosenAttacker.instanceId);
        sacrificeId = sacrificeCandidates[0].instanceId;
      }

      return {
        type: 'ATTACK',
        attackerInstanceId: chosenAttacker.instanceId,
        targetInstanceId: chosenTarget.instance ? chosenTarget.instance.instanceId : null,
        targetType: chosenTarget.targetType,
        skillId: skillId,
        chosenSacrificeInstanceId: sacrificeId
      };
    }

    // E. 他に合法行動がなければターン終了
    return {
      type: 'END_TURN'
    };
  };

  // 次に取るべき行動(1手)を決定する
  CpuAgent.prototype.step = function (state) {
    if (state.phase === global.Phases.GAME_OVER) {
      return null;
    }

    // pendingEffect が存在する場合、通常CPU行動は行わない。
    // CPU自身(P2)のpendingは自動解決し、人間(P1)のpendingなら完全停止する。
    var pending = global.getPendingEffect(state);
    if (pending) {
      return this.getPendingAction(state);
    }

    // 自分のターンでない場合は何もしない
    if (state.activePlayerId !== this.playerId) {
      return null;
    }

    if (state.phase === global.Phases.DRAW_PHASE) {
      return { type: 'ENTER_SET_PHASE' };
    }

    if (state.phase === global.Phases.SET_PHASE) {
      var player = state.player(this.playerId);
      if (player.foodSetThisTurn === 0 && player.hand.length > 0) {
        var idx = Math.floor(this.rng() * player.hand.length);
        return {
          type: 'SET_FOOD',
          instanceId: player.hand[idx].instanceId
        };
      }
      return { type: 'ENTER_MAIN_PHASE' };
    }

    if (state.phase === global.Phases.MAIN_PHASE) {
      return this.decideMainPhaseAction(state);
    }

    return null;
  };

  // 1つの行動を安全に実行し、成功したかを返す
  CpuAgent.prototype.executeAction = function (state, action) {
    if (!action) return false;

    try {
      if (action.type === 'RESOLVE_TERRITORY_SELECTION') {
        global.resolveTerritoryDrawSelection(state, this.playerId, action.instanceId);
        return true;
      }
      if (action.type === 'RESOLVE_TERRITORY_CHOICE') {
        global.resolvePendingTerritoryChoice(state, action.choice);
        return true;
      }
      if (action.type === 'RESOLVE_DISCARD_INSECT_SELECTION') {
        global.resolveDiscardInsectSelection(state, this.playerId, action.instanceId);
        return true;
      }
      if (action.type === 'RESOLVE_SPELL_TARGET_SELECTION') {
        global.resolveSpellTargetSelection(state, this.playerId, action.instanceId);
        return true;
      }
      if (action.type === 'RESOLVE_CHOICE_SELECTION') {
        global.resolveChoiceSelection(state, this.playerId, action.value);
        return true;
      }
      if (action.type === 'RESOLVE_CARD_SELECTION') {
        global.resolveCardSelection(state,this.playerId,action.instanceIds,true);
        return true;
      }
      if (action.type === 'CANCEL_CARD_USE') {
        global.cancelPendingCardUse(state,this.playerId);
        return true;
      }
      if (action.type === 'CANCEL_PENDING_ATTACK_COST') {
        global.cancelPendingAttackCost(state,this.playerId);
        return true;
      }
      if (action.type === 'ENTER_SET_PHASE') {
        global.enterSetPhase(state);
        return true;
      }
      if (action.type === 'SET_FOOD') {
        global.setFood(state, this.playerId, action.instanceId);
        return true;
      }
      if (action.type === 'ENTER_MAIN_PHASE') {
        global.enterMainPhase(state);
        return true;
      }
      if(action.type==='CANCEL_CARD_PAYMENT'){global.cancelPendingEnhancementPayment(state,this.playerId);return true;}
      if (action.type === 'SUMMON') {
        global.summonInsect(state, this.playerId, action.instanceId, {alternative:!!action.alternative});
        return true;
      }
      if (action.type === 'ACTIVATE_DISCARD_ABILITY') {
        global.activateDiscardAbility(state, this.playerId, action.sourceInstanceId, action.abilityIndex);
        return true;
      }
      if (action.type === 'ACTIVATE_FIELD_ABILITY') {
        global.activateFieldAbility(state, this.playerId, action.sourceInstanceId, action.abilityIndex);
        return true;
      }
      if (action.type === 'USE_SPELL') {
        global.useSpell(state, this.playerId, action.instanceId, action.targetInstanceId);
        return true;
      }
      if (action.type === 'USE_ENHANCEMENT') {
        global.useEnhancement(state, this.playerId, action.instanceId, action.targetInstanceId);
        return true;
      }
      if (action.type === 'ATTACK') {
        var attackHolder = global.findAnywhere(state, action.attackerInstanceId);
        var attackDef = attackHolder && global.getCardDefinition(attackHolder.instance.cardId);
        var selectedSkill = attackDef && (global.getEffectiveAttackSkills ? global.getEffectiveAttackSkills(state,attackHolder.instance) : attackDef.skills).filter(function (skill) { return skill.id === action.skillId; })[0];
        if (selectedSkill && (selectedSkill.effects || []).some(function (effect) { return effect.type === 'ATTACK_MULTIPLE_TARGETS'; })) {
          global.beginMultiTargetAttackSelection(state, action.attackerInstanceId, action.skillId);
          return true;
        }
        global.performAttack(state, action.attackerInstanceId, action.targetInstanceId, action.targetType, action.skillId, action.chosenSacrificeInstanceId);
        return true;
      }
      if (action.type === 'END_TURN') {
        global.endTurn(state);
        return true;
      }
    } catch (err) {
      console.warn('CPU action failed:', action.type, err.message);
      return false;
    }

    return false;
  };

  global.CpuAgent = CpuAgent;
})(typeof window !== 'undefined' ? window : globalThis);
