import { createResolver } from "@nuxt/kit";
import type { NuxtPage } from "nuxt/schema";
import yn from "yn";
const { resolve } = createResolver(import.meta.url);

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
	compatibilityDate: "2024-04-03",

	rootDir: typeof process.env.EXPLICIT_ROOT_DIR !== "undefined" ? process.env.EXPLICIT_ROOT_DIR : undefined,

	devtools: {
		enabled:
			typeof process.env.DISABLE_DEVTOOLS !== "undefined"
				? !yn(process.env.DISABLE_DEVTOOLS)
				: true,
	},

	app: {
		head: {
			titleTemplate: "%s - ECaaS GOV.UK",
			meta: [
				{
					name: "viewport",
					content: "width=device-width, initial-scale=1, viewport-fit=cover",
				},
				{ name: "theme-color", content: "#0b0c0c" },
			],
			link: [
				{
					rel: "icon",
					sizes: "48x48",
					href: "/static/assets/images/favicon.ico",
				},
				{
					rel: "icon",
					sizes: "any",
					href: "/static/assets/images/favicon.svg",
					type: "image/svg+xml",
				},
				{
					rel: "mask-icon",
					href: "/static/assets/images/govuk-icon-mask.svg",
					color: "#0b0c0c",
				},
				{
					rel: "apple-touch-icon",
					href: "/static/assets/images/govuk-icon-180.png",
				},
				{ rel: "manifest", href: "/static/assets/manifest.json" },
			],
			bodyAttrs: {
				class: "govuk-template__body js-enabled govuk-frontend-supported",
			},
			htmlAttrs: {
				class: "govuk-template",
			},
		},
	},

	css: ["~/assets/scss/main.scss"],

	vite: {
		css: {
			preprocessorOptions: {
				scss: {
					silenceDeprecations: [
						"global-builtin",
						"slash-div",
						"import",
					],
					additionalData: `
						@use "/node_modules/govuk-frontend/dist/govuk/settings/media-queries" as *;`,
				},
			},
			lightningcss: {
				errorRecovery: true,
			},
		},
	},

	modules: [
		"@formkit/nuxt",
		"@pinia/nuxt",
		"pinia-plugin-persistedstate/nuxt",
		"@nuxt/test-utils/module",
		"@nuxt/eslint",
		"nuxt-auth-utils",
		"@nuxtjs/robots",
		"nuxt-security",
		"@sentry/nuxt/module",
		"nuxt-gtag",
	],

	plugins: [
		"~/plugins/xray-fetch.server",
		// '~/plugins/load-store.client',
		// '~/plugins/update-store.client',
	],

	formkit: {
		autoImport: true,
		configFile: "./formkit.config.ts",
	},

	runtimeConfig: {
		public: {
			environment: process.env.NUXT_PUBLIC_ENVIRONMENT,
			sentryDsn: "",
		},
	},

	build: { transpile: ["pinia"] },
	// Pinia 3 resolves to a CommonJS build (pinia.prod.cjs) in production on Node,
	// which crashed on Lambda with: "require() of ES Module /var/task/node_modules/vue/index.mjs
	// from /var/task/node_modules/pinia/dist/pinia.prod.cjs not supported."
	// The below alias forces the ESM build of pinia.
	// We'll have to remove this once we're on Pinia 4 (ESM-only).
	// See: https://github.com/vuejs/pinia/commit/2ccb1843d6e07fd36d8186ad39093e54a437104f
	alias: { pinia: resolve("./node_modules/pinia/dist/pinia.mjs") },

	nitro: process.env.BUILD_FOR_AWS_LAMBDA
		? {
			preset: "aws-lambda",
			externals: {
				inline: ["pinia", "@sentry/vue"],
			},
		}
		: undefined,

	typescript: {
		typeCheck: true,
	},

	experimental: {
		watcher: "parcel",
	},

	hooks: {
		"pages:extend"(pages) {
			function setAuthMiddleware(pages: NuxtPage[]) {
				for (const page of pages) {
					page.meta ||= {};
					page.meta.middleware = ["authenticated"];

					if (page.children) {
						setAuthMiddleware(page.children);
					}
				}
			}

			if (process.env.NODE_ENV === "production" && process.env.BUILD_FOR_AWS_LAMBDA) {
				setAuthMiddleware(pages);
			}
		},
	},

	site: {
		indexable: false,
	},

	ignore: ["**/*.test.ts"],

	security: {
		headers: {
			strictTransportSecurity: process.env.BUILD_FOR_AWS_LAMBDA ? {
				// TODO: Increase gradually (TBC), eventually with maxAge: 63072000 and preload: true
				maxAge: 604800, // 1 week
				includeSubdomains: true,
			} : false,
			xFrameOptions: false,
			xXSSProtection: false,
		},
		rateLimiter: false,
	},

	// override XSS checking middleware for report tunnelling
	routeRules: {
		"/api/tunnel": {
			security: {
				xssValidator: false,
			},
		},
	},

	sentry: {
		sourceMapsUploadOptions: {
			org: "communitiesuk",
			project: "epb-check-part-l-frontend",
			authToken: process.env.SENTRY_AUTH_TOKEN,
		},
	},

	sourcemap: {
		client: "hidden",
	},

	gtag: {
		initCommands: [
			["consent", "default", {
				ad_user_data: "denied",
				ad_personalization: "denied",
				ad_storage: "denied",
				analytics_storage: "denied",
			}],
		],
	},
});