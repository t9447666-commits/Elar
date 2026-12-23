module.exports = {
  apps: [
    {
      name: "elar-web",
      script: "npm",
      args: "run start",
      cwd: "/var/www/elar",
      env: {
        NODE_ENV: "production",
        PORT: 3000,
      },
      max_memory_restart: "900M",
      autorestart: true,
    },
    {
      name: "elar-telegram-bot",
      script: "npm",
      args: "run bot:orders",
      cwd: "/var/www/elar",
      env: {
        NODE_ENV: "production",
      },
      autorestart: true,
    },
    {
      name: "elar-daily-radar",
      script: "npm",
      args: "run radar:sync -- --with-smetiz",
      cwd: "/var/www/elar",
      env: {
        NODE_ENV: "production",
      },
      autorestart: false,
      cron_restart: "15 3 * * *",
    },
    {
      name: "elar-daily-backup",
      script: "bash",
      args: "scripts/prod-db-backup.sh",
      cwd: "/var/www/elar",
      autorestart: false,
      cron_restart: "0 3 * * *",
    },
  ],
};
