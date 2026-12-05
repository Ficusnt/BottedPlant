/**
 * rememberCommands.js - Reminder/birthday slash command handlers
 * Extracted from bpCommand.js for modularity
 */

import { EmbedBuilder, MessageFlags } from 'discord.js';
import * as dataStore from '../dataStore.js';
import * as phraseManager from '../phraseManager.js';
import { logger } from '../logger.js';

/**
 * Handle /bp remember add
 */
async function handleRememberAdd(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const text = interaction.options.getString('texto');
  const when = interaction.options.getString('cuando');
  const channel = interaction.options.getChannel('canal') || interaction.channel;

  if (!text || !when) {
    return interaction.editReply({ 
      content: await phraseManager.getPhrase('reminders', 'addUsage')
    });
  }

  try {
    const id = await dataStore.addReminder(
      interaction.guildId,
      interaction.user.id,
      text,
      when,
      channel.id
    );
    return interaction.editReply(await phraseManager.getPhrase('reminders', 'addSuccess', 'hits', {
      id,
      when: new Date(when).toLocaleString('es-AR')
    }));
  } catch (error) {
    logger.error({ err: error }, '[Remember] Add error');
    return interaction.editReply({ 
      content: await phraseManager.getPhrase('reminders', 'addError')
    });
  }
}

/**
 * Handle /bp remember list
 */
async function handleRememberList(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const user = interaction.options.getUser('usuario') || interaction.user;
  const reminders = await dataStore.getRemindersForUser(interaction.guildId, user.id);

  if (!reminders || reminders.length === 0) {
    return interaction.editReply({ 
      content: await phraseManager.getPhrase('reminders', 'listEmpty')
    });
  }

  const list = reminders.map((r, i) => 
    `**${i + 1}.** ${r.text} -- <t:${Math.floor(new Date(r.when).getTime() / 1000)}:R> (ID: ${r.id})`
  ).join('\n');

  return interaction.editReply({ 
    content: await phraseManager.getPhrase('reminders', 'listHeader', 'hits', {
      user: user.toString(),
      list
    })
  });
}

/**
 * Handle /bp remember cancel
 */
async function handleRememberCancel(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const id = interaction.options.getString('id');
  const success = await dataStore.cancelReminder(interaction.guildId, interaction.user.id, id);

  if (!success) {
    return interaction.editReply({ 
      content: await phraseManager.getPhrase('reminders', 'cancelNotFound')
    });
  }

  return interaction.editReply(await phraseManager.getPhrase('reminders', 'cancelled', 'hits', { id }));
}

/**
 * Handle /bp birthday add
 */
async function handleBirthdayAdd(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const user = interaction.options.getUser('usuario');
  const date = interaction.options.getString('fecha');
  const channel = interaction.options.getChannel('canal') || interaction.channel;

  if (!user || !date) {
    return interaction.editReply({ 
      content: await phraseManager.getPhrase('birthdays', 'addUsage')
    });
  }

  try {
    await dataStore.addBirthday(interaction.guildId, user.id, date, channel.id);
    return interaction.editReply(await phraseManager.getPhrase('birthdays', 'addSuccess', 'hits', {
      user: user.toString(),
      date
    }));
  } catch (error) {
    logger.error({ err: error }, '[Birthday] Add error');
    return interaction.editReply({ 
      content: await phraseManager.getPhrase('birthdays', 'addError')
    });
  }
}

/**
 * Handle /bp birthday list
 */
async function handleBirthdayList(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const birthdays = await dataStore.getBirthdaysForGuild(interaction.guildId);

  if (!birthdays || birthdays.length === 0) {
    return interaction.editReply({ 
      content: await phraseManager.getPhrase('birthdays', 'listEmpty')
    });
  }

  const list = birthdays.map((b, i) => 
    `**${i + 1}.** <@${b.userId}> -- ${b.date} (ID: ${b.id})`
  ).join('\n');

  return interaction.editReply({ 
    content: await phraseManager.getPhrase('birthdays', 'listHeader', 'hits', { list })
  });
}

/**
 * Handle /bp birthday remove
 */
async function handleBirthdayRemove(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const id = interaction.options.getString('id');
  const success = await dataStore.removeBirthday(interaction.guildId, id);

  if (!success) {
    return interaction.editReply({ 
      content: await phraseManager.getPhrase('birthdays', 'removeNotFound')
    });
  }

  return interaction.editReply(await phraseManager.getPhrase('birthdays', 'removed', 'hits', { id }));
}

/**
 * Handle /bp remember clear
 */
async function handleRememberClear(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const count = await dataStore.clearRemindersForUser(interaction.guildId, interaction.user.id);
  return interaction.editReply({
    content: `✅ Se borraron ${count} recordatorio${count !== 1 ? 's' : ''}.`
  });
}

/**
 * Handle /bp birthday next — upcoming birthdays
 */
async function handleBirthdayNext(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const birthdays = await dataStore.getBirthdaysForGuild(interaction.guildId);
  if (!birthdays || birthdays.length === 0) {
    return interaction.editReply({ content: await phraseManager.getPhrase('reminders', 'birthdaysEmpty') });
  }

  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const upcoming = [];
  for (const b of birthdays) {
    const parsed = b.month != null && b.day != null
      ? { month: b.month, day: b.day }
      : dataStore.parseBirthdayDate(b.date);
    if (!parsed) {continue;}
    let occ = new Date(today.getFullYear(), parsed.month - 1, parsed.day);
    if (occ < todayStart) {occ = new Date(today.getFullYear() + 1, parsed.month - 1, parsed.day);}
    const days = Math.round((occ - todayStart) / 86400000);
    upcoming.push({ ...b, days });
  }
  upcoming.sort((a, b) => a.days - b.days);
  const next = upcoming.slice(0, 10);
  const list = next.map((b, i) =>
    `**${i + 1}.** <@${b.userId}> -- ${b.date} (en ${b.days} día${b.days !== 1 ? 's' : ''})`
  ).join('\n');
  return interaction.editReply({ content: `🎂 **Próximos cumpleaños:**\n${list}` });
}

/**
 * Handle /bp birthday today
 */
async function handleBirthdayToday(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const birthdays = await dataStore.getBirthdaysForGuild(interaction.guildId);
  const now = new Date();
  const today = { month: now.getMonth() + 1, day: now.getDate() };
  const todays = birthdays.filter((b) => {
    const parsed = b.month != null && b.day != null
      ? { month: b.month, day: b.day }
      : dataStore.parseBirthdayDate(b.date);
    return parsed && parsed.month === today.month && parsed.day === today.day;
  });
  if (!todays.length) {
    return interaction.editReply({ content: '🎂 No hay cumpleaños hoy.' });
  }
  const list = todays.map((b) => `<@${b.userId}> -- ${b.date}`).join('\n');
  return interaction.editReply({ content: `🎂 **Cumpleaños de hoy:**\n${list}` });
}

export {
  handleRememberAdd,
  handleRememberList,
  handleRememberCancel,
  handleRememberClear,
  handleBirthdayAdd,
  handleBirthdayList,
  handleBirthdayRemove,
  handleBirthdayNext,
  handleBirthdayToday,
};
