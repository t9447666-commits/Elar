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
      name: "elar-order-bot",
      script: "npm",
      args: "run bot:orders",
      cwd: "/var/www/elar",
      env: {
        NODE_ENV: "production",
      },
      autorestart: true,
    },
    {
      name: "elar-owner-bot",
      script: "npm",
      args: "run bot:owner",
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
  ],
};
