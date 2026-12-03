// pm2 ecosystem — run all 4 constituencies simultaneously
// Usage:
//   pm2 start ecosystem.config.js           ← start all
//   pm2 start ecosystem.config.js --only qadian
//   pm2 start ecosystem.config.js --only ajnala
//   pm2 restart qadian
//   pm2 logs qadian

module.exports = {
  apps: [
    {
      name: "qadian",
      script: "node_modules/.bin/next",
      args: "start",
      cwd: __dirname,
      env: {
        PORT: 5007,
        NEXT_PUBLIC_API_URL: "http://192.168.0.2:5008",
        NEXT_PUBLIC_CONSTITUENCY_ID: "qadian",
        NODE_ENV: "production",
      },
    },
    {
      name: "ajnala",
      script: "node_modules/.bin/next",
      args: "start",
      cwd: __dirname,
      env: {
        PORT: 5017,
        NEXT_PUBLIC_API_URL: "http://192.168.0.2:5018",
        NEXT_PUBLIC_CONSTITUENCY_ID: "ajnala",
        NODE_ENV: "production",
      },
    },
    {
      name: "majitha",
      script: "node_modules/.bin/next",
      args: "start",
      cwd: __dirname,
      env: {
        PORT: 5027,
        NEXT_PUBLIC_API_URL: "http://192.168.0.2:5028",
        NEXT_PUBLIC_CONSTITUENCY_ID: "majitha",
        NODE_ENV: "production",
      },
    },
    {
      name: "tarntaran",
      script: "node_modules/.bin/next",
      args: "start",
      cwd: __dirname,
      env: {
        PORT: 5037,
        NEXT_PUBLIC_API_URL: "http://192.168.0.2:5038",
        NEXT_PUBLIC_CONSTITUENCY_ID: "tarntaran",
        NODE_ENV: "production",
      },
    },
  ],
};
