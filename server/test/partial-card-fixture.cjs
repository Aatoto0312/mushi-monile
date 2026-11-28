'use strict';

// Register only in the isolated match runtime created by the calling test.
module.exports = function registerPartialCard(runtime) {
  const c = runtime.context;
  const id = 'fixture_partial_insect';
  if (!c.cardRegistry.has(id)) {
    c.cardRegistry.register(new c.CardDefinition({
      id, name: '検証用の未実装虫', set:'FIXTURE', type:'INSECT',
      implementationStatus:c.CardStatus.PARTIAL
    }));
  }
  return id;
};
