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

  // 🟩 LEVEL UP COMMAND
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

  // 🟥 LEVEL DOWN COMMAND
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
    levels[user.id] = Math.max(0, levels[user.id] - amount); // preventing going below 0

    saveLevels();
    message.channel.send(`⬇${user.username} has been leveled down to **${levels[user.id]}**.`);
  }

  // 🧾 CHECK LEVEL COMMAND
  else if (command === "level") {
    const user = message.mentions.users.first() || message.author;
    const userLevel = levels[user.id] || 0;
    message.channel.send(`${user.username} is currently level **${userLevel}**.`);
  }

  // 🏆 LEADERBOARD COMMAND
  else if (command === "leaderboard") {
    const sorted = Object.entries(levels)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5);

    if (sorted.length === 0) return message.channel.send("No level data yet!");

    let reply = "🏆 **Top 5 Leaderboard** 🏆\n";
    for (let i = 0; i < sorted.length; i++) {
      const [id, level] = sorted[i];
      const user = message.guild.members.cache.get(id);
      reply += `\n**${i + 1}.** ${user ? user.user.username : "Unknown User"} — Level ${level}`;
    }
    message.channel.send(reply);
  }
});

client.login(process.env.TOKEN);