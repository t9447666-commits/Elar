module.exports = {
  apps: [
    {
      name: "elar-web",
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3000",
      cwd: "/var/www/elar",
      instances: 2,
      exec_mode: "cluster",
      kill_timeout: 5000,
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
