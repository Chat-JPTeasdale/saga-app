import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
	deleteCharacterAction,
	sendInvitationsAction,
	updateCharacterAction,
	updateUserAction,
} from "~/server/functions/family";

export const Route = createFileRoute("/_authenticated/family/members")({
	component: MembersPage,
});

function MembersPage() {
	const { family } = Route.useRouteContext();
	const [editingUserId, setEditingUserId] = useState<number | null>(null);
	const [editingName, setEditingName] = useState("");
	const [isUpdating, setIsUpdating] = useState(false);
	const [invitations, setInvitations] = useState([{ name: "", email: "" }]);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [showInviteForm, setShowInviteForm] = useState(false);
	const [inviteError, setInviteError] = useState("");
	const [inviteSuccess, setInviteSuccess] = useState("");
	const [editingCharacterId, setEditingCharacterId] = useState<number | null>(
		null,
	);
	const [editingCharacterName, setEditingCharacterName] = useState("");
	const [copySuccess, setCopySuccess] = useState("");

	if (!family) return null;

	const sortedMembers = [...family.users].sort((a, b) => {
		const nameA = a.firstName || a.email || "";
		const nameB = b.firstName || b.email || "";
		return nameA.localeCompare(nameB);
	});

	async function saveName(_userId: number) {
		if (!editingName.trim()) return;
		setIsUpdating(true);
		await updateUserAction({ data: { firstName: editingName.trim() } });
		setIsUpdating(false);
		setEditingUserId(null);
	}

	async function submitInvitations() {
		setIsSubmitting(true);
		setInviteError("");
		setInviteSuccess("");

		const valid = invitations.filter(
			(inv) => inv.name.trim() || inv.email.trim(),
		);
		if (valid.length === 0) {
			setInviteError("Please add at least one invitation");
			setIsSubmitting(false);
			return;
		}

		try {
			await sendInvitationsAction({
				data: {
					familyId: family.id,
					invitations: valid,
					origin: window.location.origin,
				},
			});
			setInviteSuccess("Successfully sent invitations!");
		} catch {
			setInviteError("Failed to send invitations. Please try again.");
		}
		setIsSubmitting(false);
	}

	async function copyInviteLink() {
		if (!family.joinToken) return;
		const link = `${window.location.origin}/join?token=${family.joinToken}`;
		await navigator.clipboard.writeText(link);
		setCopySuccess("Invite link copied to clipboard!");
		setTimeout(() => setCopySuccess(""), 3000);
	}

	return (
		<div className="flex-1 overflow-y-auto">
			<div className="mx-auto max-w-4xl p-4">
				<div className="mb-6">
					<h2 className="font-display text-text-dark text-3xl font-bold">
						Family Members
					</h2>
					<p className="text-secondary mt-2">
						{family.users.length} member
						{family.users.length !== 1 ? "s" : ""} in {family.name}
					</p>
				</div>

				{/* Members List */}
				<div className="space-y-3 mb-8">
					{sortedMembers.map((member) => (
						<div
							key={member.id}
							className="border-border rounded-lg border bg-white dark:bg-background-secondary p-4"
						>
							{editingUserId === member.id ? (
								<div className="flex gap-2">
									<input
										type="text"
										value={editingName}
										onChange={(e) => setEditingName(e.target.value)}
										className="flex-1 rounded-lg border border-border-secondary px-3 py-2"
									/>
									<button
										type="button"
										onClick={() => saveName(member.id)}
										disabled={isUpdating}
										className="bg-primary text-background rounded-lg px-4 py-2"
									>
										Save
									</button>
									<button
										type="button"
										onClick={() => setEditingUserId(null)}
										className="border border-border rounded-lg px-4 py-2"
									>
										Cancel
									</button>
								</div>
							) : (
								<div className="flex items-center justify-between">
									<div>
										<div className="text-text-dark font-medium">
											{member.firstName || "Unnamed"}
										</div>
										<div className="text-text-muted text-sm">
											{member.email}
										</div>
									</div>
									<button
										type="button"
										onClick={() => {
											setEditingUserId(member.id);
											setEditingName(member.firstName || "");
										}}
										className="text-primary text-sm"
									>
										Edit
									</button>
								</div>
							)}
						</div>
					))}
				</div>

				{/* Characters */}
				{family.characters.length > 0 && (
					<div className="mb-8">
						<h3 className="font-display text-text-dark text-xl font-semibold mb-4">
							Characters
						</h3>
						<div className="space-y-3">
							{family.characters.map((character) => (
								<div
									key={character.id}
									className="border-border rounded-lg border bg-white dark:bg-background-secondary p-4"
								>
									{editingCharacterId === character.id ? (
										<div className="flex gap-2">
											<input
												type="text"
												value={editingCharacterName}
												onChange={(e) =>
													setEditingCharacterName(e.target.value)
												}
												className="flex-1 rounded-lg border border-border-secondary px-3 py-2"
											/>
											<button
												type="button"
												onClick={async () => {
													await updateCharacterAction({
														data: {
															familyId: family.id,
															characterId: character.id,
															name: editingCharacterName.trim(),
														},
													});
													setEditingCharacterId(null);
												}}
												className="bg-primary text-background rounded-lg px-4 py-2"
											>
												Save
											</button>
											<button
												type="button"
												onClick={() => setEditingCharacterId(null)}
												className="border border-border rounded-lg px-4 py-2"
											>
												Cancel
											</button>
										</div>
									) : (
										<div className="flex items-center justify-between">
											<div>
												<div className="text-text-dark font-medium">
													{character.name}
												</div>
												<div className="text-text-muted text-sm">
													{character.description}
												</div>
											</div>
											<div className="flex gap-2">
												<button
													type="button"
													onClick={() => {
														setEditingCharacterId(character.id);
														setEditingCharacterName(character.name);
													}}
													className="text-primary text-sm"
												>
													Edit
												</button>
												<button
													type="button"
													onClick={async () => {
														if (confirm("Delete this character?")) {
															await deleteCharacterAction({
																data: {
																	familyId: family.id,
																	characterId: character.id,
																},
															});
														}
													}}
													className="text-red-500 text-sm"
												>
													Delete
												</button>
											</div>
										</div>
									)}
								</div>
							))}
						</div>
					</div>
				)}

				{/* Invite Section */}
				<div className="mb-8">
					<div className="flex items-center justify-between mb-4">
						<h3 className="font-display text-text-dark text-xl font-semibold">
							Invite Members
						</h3>
						<div className="flex gap-2">
							<button
								type="button"
								onClick={copyInviteLink}
								className="border border-border rounded-lg px-4 py-2 text-sm"
							>
								Copy Invite Link
							</button>
							<button
								type="button"
								onClick={() => setShowInviteForm(!showInviteForm)}
								className="bg-primary text-background rounded-lg px-4 py-2 text-sm"
							>
								{showInviteForm ? "Cancel" : "Send Invitations"}
							</button>
						</div>
					</div>

					{copySuccess && (
						<p className="text-green-600 text-sm mb-4">{copySuccess}</p>
					)}

					{showInviteForm && (
						<div className="space-y-4">
							{invitations.map((inv, idx) => (
								<div
									key={`inv-${idx}`}
									className="border-border rounded-lg border p-4 flex gap-4"
								>
									<input
										type="text"
										placeholder="Name"
										value={inv.name}
										onChange={(e) => {
											const next = [...invitations];
											next[idx].name = e.target.value;
											setInvitations(next);
										}}
										className="flex-1 rounded-lg border border-border-secondary px-3 py-2"
									/>
									<input
										type="email"
										placeholder="Email"
										value={inv.email}
										onChange={(e) => {
											const next = [...invitations];
											next[idx].email = e.target.value;
											setInvitations(next);
										}}
										className="flex-1 rounded-lg border border-border-secondary px-3 py-2"
									/>
									{invitations.length > 1 && (
										<button
											type="button"
											onClick={() =>
												setInvitations(invitations.filter((_, i) => i !== idx))
											}
											className="text-red-500"
										>
											Remove
										</button>
									)}
								</div>
							))}
							<div className="flex gap-4">
								<button
									type="button"
									onClick={() =>
										setInvitations([...invitations, { name: "", email: "" }])
									}
									className="text-primary text-sm"
								>
									+ Add another
								</button>
								<button
									type="button"
									onClick={submitInvitations}
									disabled={isSubmitting}
									className="bg-primary text-background rounded-lg px-6 py-2"
								>
									{isSubmitting ? "Sending..." : "Send Invitations"}
								</button>
							</div>
							{inviteError && (
								<p className="text-red-500 text-sm">{inviteError}</p>
							)}
							{inviteSuccess && (
								<p className="text-green-600 text-sm">{inviteSuccess}</p>
							)}
						</div>
					)}
				</div>
			</div>
		</div>
	);
}
