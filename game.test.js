const assert = require('assert'), { play } = require('./game.js');
assert.deepStrictEqual(play({ champ: 'r', streak: 2 }, 'p'), { champ: 'p', streak: 1, result: 'new' });
assert.deepStrictEqual(play({ champ: 'r', streak: 2 }, 's'), { champ: 'r', streak: 3, result: 'keep' });
assert.deepStrictEqual(play({ champ: 'r', streak: 2 }, 'r'), { champ: 'r', streak: 2, result: 'draw' });
assert.strictEqual(play({ champ: 's', streak: 0 }, 'r').result, 'new');
assert.strictEqual(play({ champ: 'p', streak: 0 }, 's').result, 'new');
console.log('통과');
