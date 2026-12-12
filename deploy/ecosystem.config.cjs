const path = require("node:path");

module.exports = {
	apps: [
		{
			name: "mailmonk",
			cwd: path.resolve(__dirname, ".."),
			script: "npm",
			args: "run start",
			env: {
				NODE_ENV: "production",
				PORT: "3000",
				HOSTNAME: "127.0.0.1",
				NODE_OPTIONS: "--max-old-space-size=512",
			},
			max_memory_restart: "650M",
			time: true,
		},
	],
};
