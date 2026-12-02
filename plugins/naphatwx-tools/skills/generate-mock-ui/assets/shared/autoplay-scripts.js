// Mock-only: one action list per ui scenario that has a play entry (same ids as ../use-cases.js), played by player.js.
// Every step has a caption; targets are data-mock hooks; the last step is an expect. Before a step that writes data,
// check the start state (the row is not there yet), so a dirty start stops red instead of passing by luck.

var AUTOPLAY = (function () {
    const c = (target, caption) => ({ do: 'click', target, caption });
    const e = (target, caption, check = {}) => ({ do: 'expect', target, caption, ...check });
    const type = (target, text, caption) => ({ do: 'type', target, text, caption });

    return {
        'read-list': [
            e('row-1', 'Second thing is on top, PENDING', { text: ['Second thing', 'PENDING'] }),
            e('row-2', 'Then First thing, READY', { text: ['First thing', 'READY'] }),
            c('refresh', 'Press Refresh'),
            e('row-1', 'Still newest first after Refresh', { text: 'Second thing' }),
        ],
        'read-failed': [
            e('list', '"No things match this filter" — not an error', { text: 'No things match this filter', notText: 'Could not load' }),
        ],
        'read-empty': [
            e('list', '"Nothing yet" — not an error', { text: ['Nothing yet', 'No things have been created.'], notText: 'Could not load' }),
        ],
        'read-unreachable': [
            e('list', '"Could not load" — never an empty list', { text: ['Could not load', 'The service could not be reached. Try again.'] }),
            e('retry', 'Retry is offered'),
        ],
        'read-retry': [
            e('retry', 'Start: the first read failed'),
            c('retry', 'Press Retry'),
            e('row-1', 'The list loads: Second thing on top', { text: 'Second thing' }),
        ],
        'create-thing': [
            e('list', 'Start: no Third thing yet', { text: 'Second thing', notText: 'Third thing' }),
            c('create', 'Press Create'),
            { do: 'await', target: 'modal', caption: 'The Create form opens' },
            type('name', 'Third thing', 'Type Third thing in Name'),
            c('submit', 'Press Create in the form'),
            e('modal', 'The form closes', { absent: true }),
            e('toast', 'Toast: "Third thing was created."', { text: 'Third thing was created.' }),
            e('row-1', 'Third thing tops the list as PENDING', { text: ['Third thing', 'PENDING'] }),
        ],
        'create-empty-name': [
            e('modal', 'Start: the Create form is open', { text: 'Create thing' }),
            c('submit', 'Press Create in the form'),
            e('name-error', 'Under Name: "Name is required."', { text: 'Name is required.' }),
        ],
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
