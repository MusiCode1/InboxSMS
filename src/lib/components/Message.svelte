<script lang="ts">
	import type { Message as MessageType } from '$lib/types';
	import { formatPhone } from '$lib/utils/phone';
	import { formatServerDate } from '$lib/pure/datetime';

	interface Props {
		message: MessageType;
	}

	let { message }: Props = $props();

	let showCopied = $state(false);

	function findCode(text: string): string | null {
		const match = text.match(/\b\d{4,7}\b/);
		return match ? match[0] : null;
	}

	async function copyCode() {
		const code = findCode(message.message);
		if (code) {
			await navigator.clipboard.writeText(code);
			showCopied = true;
			setTimeout(() => {
				showCopied = false;
			}, 1000);
		}
	}
</script>

<div class="mb-3 rounded-lg border border-gray-200 bg-gray-50 p-4">
	<div class="mb-2 flex justify-between text-sm text-gray-600">
		<span>תאריך: {formatServerDate(message.receive_date)}</span>
		<span>מאת: {formatPhone(message.source)}</span>
	</div>
	<div class="text-gray-800">
		{message.message}
	</div>
	<div class="mt-2 flex items-center justify-between text-sm text-gray-600">
		<span>נשלח אל: {formatPhone(message.destination)}</span>
		{#if findCode(message.message)}
			<button
				onclick={copyCode}
				class="relative rounded-md bg-blue-500 px-3 py-1 text-sm text-white transition-colors hover:bg-blue-600"
			>
				{#if showCopied}
					הועתק ✓
				{:else}
					העתק קוד
				{/if}
			</button>
		{/if}
	</div>
</div>
