import type { ReactNode } from "react";

interface DialogProps {
	open: boolean;
	onClose?: () => void;
	children: ReactNode;
	header?: ReactNode;
	actions?: ReactNode;
}

export function Dialog({
	open,
	onClose,
	children,
	header,
	actions,
}: DialogProps) {
	if (!open) return null;

	return (
		<div
			className="fixed inset-0 z-50 flex h-full w-full items-center justify-center overflow-y-auto overflow-x-hidden bg-text-dark/40 dark:bg-background/80"
			onClick={onClose}
			onKeyDown={(e) => {
				if (e.key === "Escape") onClose?.();
			}}
			role="dialog"
			tabIndex={-1}
			aria-modal="true"
		>
			<div
				className="relative max-h-full p-4"
				onClick={(e) => e.stopPropagation()}
				onKeyDown={() => {}}
				role="presentation"
			>
				<div className="relative rounded-lg bg-white dark:bg-background-secondary shadow-lg">
					{header && (
						<div className="flex items-center justify-between rounded-t border-b border-border p-4 md:p-5">
							<h3 className="font-display text-xl font-semibold text-text-dark">
								{header}
							</h3>
							<button
								type="button"
								onClick={onClose}
								className="ms-auto inline-flex h-8 w-8 items-center justify-center rounded-lg bg-transparent text-sm text-text-muted hover:bg-background-secondary hover:text-text-dark"
							>
								<svg
									className="h-3 w-3"
									xmlns="http://www.w3.org/2000/svg"
									fill="none"
									viewBox="0 0 14 14"
								>
									<path
										stroke="currentColor"
										strokeLinecap="round"
										strokeLinejoin="round"
										strokeWidth="2"
										d="m1 1 6 6m0 0 6 6M7 7l6-6M7 7l-6 6"
									/>
								</svg>
							</button>
						</div>
					)}
					<div className="space-y-4 p-4 md:p-5">{children}</div>
					{actions && (
						<div className="flex items-center rounded-b border-t border-border p-4 md:p-5">
							{actions}
						</div>
					)}
				</div>
			</div>
		</div>
	);
}
