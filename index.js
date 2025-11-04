require("dotenv").config();
const fs = require("fs");
const { Client, GatewayIntentBits } = require("discord.js");

// Create client
const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent],
});

const levelsFile = "./levels.json";

// Load or initialize levels data
let levels = {};
if (fs.existsSync(levelsFile)) {
  try {
    levels = JSON.parse(fs.readFileSync(levelsFile));
  } catch {
    levels = {};
  }
}

// Function to save levels data
function saveLevels() {
  fs.writeFileSync(levelsFile, JSON.stringify(levels, null, 2));
}

client.on("ready", () => {
  console.log(`Logged in as ${client.user.tag}`);
});

client.on("messageCreate", (message) => {
  if (message.author.bot) return;

  const prefix = "lvl";
  if (!message.content.toLowerCase().startsWith(prefix)) return;

  const args = message.content.slice(prefix.length).trim().split(/ +/);
  const command = args.shift().toLowerCase();

  // level up command
  if (command === "levelup") {
    if (!message.member.permissions.has("ManageGuild")) {
      return message.reply("You don't have permission to use this command.");
    }

    const user = message.mentions.users.first();
    const amount = parseInt(args.find(arg => !isNaN(arg)));

    if (!user || isNaN(amount)) {
      return message.reply("Usage: `lvl levelup @user <amount>`");
    }

    if (!levels[user.id]) levels[user.id] = 0;
    levels[user.id] += amount;

    saveLevels();
    message.channel.send(`${user.username} has been leveled up to **${levels[user.id]}**!`);
  }

  // level down commandd
  else if (command === "leveldown") {
    if (!message.member.permissions.has("ManageGuild")) {
      return message.reply("You don't have permission to use this command.");
    }

    const user = message.mentions.users.first();
    const amount = parseInt(args.find(arg => !isNaN(arg)));

    if (!user || isNaN(amount)) {
      return message.reply("Usage: `lvl leveldown @user <amount>`");
    }

    if (!levels[user.id]) levels[user.id] = 0;
    levels[user.id] = Math.max(0, levels[user.id] - amount);

    saveLevels();
    message.channel.send(`${user.username} has been leveled down to **${levels[user.id]}**.`);
  }

  // check level command
  else if (command === "level") {
    const user = message.mentions.users.first() || message.author;
    const userLevel = levels[user.id] || 0;
    message.channel.send(`${user.username} is currently level **${userLevel}**.`);
  }

  // check lb command
  else if (command === "lb") {
    const { EmbedBuilder } = require("discord.js");

    if (Object.keys(levels).length === 0) {
      return message.channel.send("No level data found yet!");
    }

    const sorted = Object.entries(levels).sort(([, a], [, b]) => b - a);

    // formatting string
    let desc = "";
    for (let i = 0; i < sorted.length; i++) {
      const [id, level] = sorted[i];
      const user = message.guild.members.cache.get(id);
      const name = user ? user.user.username : "Unknown User";
      desc += `**${i + 1}.** ${name} — Level ${level}\n`;
    }

    if (desc.length > 2048) {
      desc = desc.substring(0, 2000) + "\n... (too many entries to display)";
    }

    const embed = new EmbedBuilder()
      .setColor("#d522e6")
      .setTitle("Levelboard")
      .setDescription(desc)
      .setFooter({ text: `Total users: ${Object.keys(levels).length}` })
      .setTimestamp();

    message.channel.send({ embeds: [embed] });
  }
});

client.login(process.env.TOKEN);