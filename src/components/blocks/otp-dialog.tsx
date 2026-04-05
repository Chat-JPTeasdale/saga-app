import { useCallback, useEffect, useState } from "react";
import { Dialog } from "../ui/dialog";
import { OtpInput } from "./otp-input";

interface OtpDialogProps {
	type: "email" | "phone";
	destination: string;
	open: boolean;
	onClose: () => void;
	onConfirm: (code: string) => Promise<void>;
	extraData?: Record<string, string>;
}

export function OtpDialog({
	type,
	destination,
	open,
	onClose,
	onConfirm,
	extraData,
}: OtpDialogProps) {
	const [code, setCode] = useState("");
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState("");

	useEffect(() => {
		if (!open) {
			setCode("");
			setError("");
		}
	}, [open]);

	const handleSubmit = useCallback(async () => {
		setLoading(true);
		setError("");
		try {
			await onConfirm(code);
		} catch (e) {
			setError(e instanceof Error ? e.message : "Verification failed");
		}
		setLoading(false);
	}, [code, onConfirm]);

	useEffect(() => {
		if (code.length === 6) {
			handleSubmit();
		}
	}, [code, handleSubmit]);

	return (
		<Dialog open={open} onClose={onClose}>
			<div className="flex flex-col items-center space-y-3">
				<h3 className="text-text-dark">Enter the verification code sent to:</h3>
				<h3 className="text-primary font-semibold">{destination}</h3>

				<OtpInput
					code={code}
					onChange={setCode}
					numInputs={6}
					disabled={loading}
				/>

				<button
					type="button"
					className="bg-primary text-background hover:bg-primary-hover w-full rounded-lg p-3 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50"
					onClick={onClose}
					disabled={loading}
				>
					{loading ? (
						<span className="inline-block animate-spin">&#x27F3;</span>
					) : (
						"Back"
					)}
				</button>

				{error && <div className="text-red-600 dark:text-red-400">{error}</div>}
			</div>
		</Dialog>
	);
}
