import { firstNameTag } from "./merge-tags.js";

const GREETING = `Hi ${firstNameTag("there")},`;

// Starter templates for new campaign drafts (DialogNewCampaign + create_campaign action).
export const CAMPAIGN_TEMPLATES = [
	{
		id: "weekly-digest",
		name: "Weekly Digest",
		description: "Curated issue with an intro note, three structured highlights, and a CTA.",
		subject: "Weekly Digest · 3 highlights worth reading",
		previewText: "This week's top takeaways, links, and updates in two minutes.",
		format: "rich",
		content: [
			`<p>${GREETING}</p>`,
			"<p>Here are three things worth your time this week:</p>",
			"<h2>1. First headline</h2>",
			"<p>Share the most important story or lesson from this week in two or three crisp sentences.</p>",
			"<h2>2. Second headline</h2>",
			"<p>Add a practical tip, link, or milestone your readers can act on right away.</p>",
			"<h2>3. Third headline</h2>",
			"<p>Wrap up with one resource or behind-the-scenes note.</p>",
			'<div data-button=""><a href="https://example.com">Read the full post</a></div>',
			"<p>Until next week,</p>",
			"<p>Your team</p>",
		].join(""),
	},
	{
		id: "product-launch",
		name: "Product Launch",
		description: "Feature release layout with hero headline, benefits list, and launch button.",
		subject: "Introducing something new",
		previewText: "See what changed, why we built it, and how to try it today.",
		format: "rich",
		content: [
			`<p>${GREETING}</p>`,
			"<h2>What is new</h2>",
			"<p>Today we are launching a faster, simpler way to get results without extra setup.</p>",
			"<p><strong>Why we built it:</strong> explain the problem your subscribers kept running into and what gets easier now.</p>",
			"<ul><li><p><strong>Key highlight one:</strong> describe the main benefit clearly.</p></li><li><p><strong>Key highlight two:</strong> share how much time or effort it saves.</p></li><li><p><strong>Included automatically:</strong> let readers know how to access it right away.</p></li></ul>",
			'<div data-button=""><a href="https://example.com">Try it now</a></div>',
			"<p>Reply to this email if you try it out—we read every note.</p>",
		].join(""),
	},
	{
		id: "welcome-letter",
		name: "Welcome Letter",
		description: "Friendly reader greeting setting expectations and inviting replies.",
		subject: "Welcome—glad you are here",
		previewText: "What to expect from future issues and how to get started.",
		format: "rich",
		content: [
			`<p>${GREETING}</p>`,
			"<p>Thanks for subscribing. You are now on the list to get our best updates straight to your inbox.</p>",
			"<h2>What to expect</h2>",
			"<ul><li><p>Clear, practical issues—no fluff or daily clutter.</p></li><li><p>Early access to new guides, launches, and behind-the-scenes notes.</p></li></ul>",
			'<div data-button=""><a href="https://example.com">Explore our top issues</a></div>',
			"<p>Hit reply anytime and tell us what you are working on right now.</p>",
		].join(""),
	},
	{
		id: "announcement",
		name: "Announcement",
		description: "Focused single-topic update with key date, summary, and clear action link.",
		subject: "Quick announcement for subscribers",
		previewText: "Important update and key details inside.",
		format: "rich",
		content: [
			`<p>${GREETING}</p>`,
			"<h2>Here is what is happening</h2>",
			"<p>We wanted to share an important update with you first. Summarize the news, what changes, and when it takes effect.</p>",
			"<p><strong>Key date:</strong> add the timeline or deadline readers should keep in mind.</p>",
			'<div data-button=""><a href="https://example.com">View full details</a></div>',
			"<p>Thanks for being part of the community.</p>",
		].join(""),
	},
	{
		id: "quick-update",
		name: "Quick Update",
		description: "Clean plain-letter format written like a personal 1-to-1 email.",
		subject: "A quick note from us",
		previewText: "One short update before the week wraps up.",
		format: "rich",
		content: [
			`<p>${GREETING}</p>`,
			"<p>Just a quick note to share what we shipped this week and what is coming up next.</p>",
			"<p>First, thank you to everyone who replied to the last issue—your feedback shaped what we are building now.</p>",
			"<p>If you have a question or want early access, just reply directly to this email.</p>",
			"<p>Talk soon,</p>",
			"<p>Founder</p>",
		].join(""),
	},
];

export const CAMPAIGN_TEMPLATE_IDS = CAMPAIGN_TEMPLATES.map(({ id }) => id);

export function getCampaignTemplate(id) {
	return CAMPAIGN_TEMPLATES.find((template) => template.id === id) ?? null;
}
