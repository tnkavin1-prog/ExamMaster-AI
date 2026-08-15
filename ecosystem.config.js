module.exports = {
  apps: [
    {
      name: 'examverse',
      script: 'server.js',
      cwd: 'C:\\Users\\tnkav\\ExamMaster-AI',
      env: {
        NODE_ENV: 'production',
        PORT: 3000
      },
      autorestart: true,
      watch: false,
      max_memory_restart: '1G'
    }
  ]
};
