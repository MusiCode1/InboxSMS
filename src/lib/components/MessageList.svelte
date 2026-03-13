<script lang="ts">
	import Message from './Message.svelte';
	import type { Message as MessageType } from '$lib/types';
	import type { RefreshResponse, LogoutResponse } from '$lib/utils/forms';
	import { enhance } from '$app/forms';
	import type { ActionResult } from '@sveltejs/kit';
	import { slide } from 'svelte/transition';

	let { grouped = $bindable({}), phoneNumbers = $bindable([]) } = $props<{
		grouped: Record<string, MessageType[]>;
		phoneNumbers: string[];
	}>();

	let isRefreshing = $state(false);

	// מצב פתוח/סגור לכל סקשן - ברירת מחדל פתוח
	let openSections = $state<Record<string, boolean>>({});

	function isOpen(phone: string): boolean {
		return openSections[phone] !== false;
	}

	function toggle(phone: string) {
		openSections[phone] = !isOpen(phone);
	}

	function handleRefresh() {
		return () => {
			isRefreshing = true;

			return async ({ result }: { result: ActionResult }) => {
				if (result.type === 'success') {
					const data = result.data as RefreshResponse;
					if (data?.success) {
						if (data.grouped) grouped = data.grouped;
						if (data.phoneNumbers) phoneNumbers = data.phoneNumbers;
					}
				}
				isRefreshing = false;
			};
		};
	}

	let allPhones = $derived(Object.keys(grouped));
</script>

<div>
	<div class="mb-5 flex gap-3">
		<form method="POST" action="?/refresh" class="m-0" use:enhance={handleRefresh()}>
			<button
				type="submit"
				class="rounded-lg bg-blue-500 px-4 py-2 text-white transition-colors hover:bg-blue-600"
				disabled={isRefreshing}
			>
				{#if isRefreshing}
					מרענן...
				{:else}
					רענן הודעות
				{/if}
			</button>
		</form>

		<form
			method="POST"
			action="?/logout"
			class="m-0"
			use:enhance={() => {
				return async ({ result }: { result: ActionResult }) => {
					if (result.type === 'success') {
						const data = result.data as LogoutResponse;
						if (data?.success) {
							window.location.href = '/';
						}
					}
				};
			}}
		>
			<button
				type="submit"
				class="rounded-lg bg-red-500 px-4 py-2 text-white transition-colors hover:bg-red-600"
			>
				התנתק
			</button>
		</form>
	</div>

	<div class="space-y-4">
		{#each allPhones as phone (phone)}
			{@const messages = grouped[phone] ?? []}
			<div class="rounded-lg border border-gray-200 bg-white shadow-sm">
				<button
					onclick={() => toggle(phone)}
					class="flex w-full items-center justify-between px-4 py-3 text-right font-medium text-gray-800 hover:bg-gray-50 transition-colors"
				>
					<span class="flex items-center gap-2">
						<span class="text-gray-400">{isOpen(phone) ? '▾' : '▸'}</span>
						<span>{phone}</span>
						<span class="rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-700">
							{messages.length}
						</span>
					</span>
				</button>

				{#if isOpen(phone)}
					<div transition:slide={{ duration: 200 }} class="border-t border-gray-100 px-4 pb-4 pt-2">
						{#if messages.length === 0}
							<p class="py-2 text-sm text-gray-400">אין הודעות</p>
						{:else}
							<div class="space-y-3">
								{#each messages as message (message.receive_date + message.source)}
									<Message {message} />
								{/each}
							</div>
						{/if}
					</div>
				{/if}
			</div>
		{/each}
	</div>
</div>
