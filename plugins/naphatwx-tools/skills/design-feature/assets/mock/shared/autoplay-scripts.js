// Mock-only: one action list per ui scenario that has a play entry (same ids as ../use-cases.js), played by player.js.
// Every step has a caption; targets are data-mock hooks; the last step is an expect. Before a step that writes data,
// check the start state (the row is not there yet), so a dirty start stops red instead of passing by luck.

var AUTOPLAY = (function () {
    const c = (target, caption) => ({ do: 'click', target, caption });
    const e = (target, caption, check = {}) => ({ do: 'expect', target, caption, ...check });
    const type = (target, text, caption) => ({ do: 'type', target, text, caption });

    return {
        'create-read-only': [
            e('row-1', 'The list still reads Second thing on top', { text: 'Second thing' }),
            e('create', 'No Create button at all', { absent: true }),
        ],
        'create-archived': [
            e('create', 'Create is disabled', { disabled: true }),
            e('create-reason', 'Under it: the archived reason', { text: 'This owner is archived. Things cannot be created.' }),
        ],
    };
})();
