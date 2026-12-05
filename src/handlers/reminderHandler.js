import {
  handleRememberAdd,
  handleRememberList,
  handleRememberCancel,
  handleRememberClear,
  handleBirthdayAdd,
  handleBirthdayList,
  handleBirthdayRemove,
  handleBirthdayNext,
  handleBirthdayToday,
} from '../commands/rememberCommands.js';

async function handleReminderInteraction(group, sub, interaction) {
  // Remember subcommands are under 'remember' group
  if (group === 'remember') {
    switch (sub) {
      case 'add': await handleRememberAdd(interaction); break;
      case 'list': await handleRememberList(interaction); break;
      case 'cancel': await handleRememberCancel(interaction); break;
      case 'remove': await handleRememberCancel(interaction); break;
      case 'clear': await handleRememberClear(interaction); break;
      default: return false;
    }
    return true;
  }

  // Birthday subcommands are under 'birthday' group
  if (group === 'birthday') {
    switch (sub) {
      case 'add': await handleBirthdayAdd(interaction); break;
      case 'list': await handleBirthdayList(interaction); break;
      case 'remove': await handleBirthdayRemove(interaction); break;
      case 'next': await handleBirthdayNext(interaction); break;
      case 'today': await handleBirthdayToday(interaction); break;
      default: return false;
    }
    return true;
  }

  return false;
}

export { handleReminderInteraction };