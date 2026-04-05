import { useCallback, useEffect, useRef } from "react";

interface OtpInputProps {
	code: string;
	onChange: (code: string) => void;
	numInputs?: number;
	disabled?: boolean;
	name?: string;
}

export function OtpInput({
	code,
	onChange,
	numInputs = 6,
	disabled = false,
	name,
}: OtpInputProps) {
	const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

	useEffect(() => {
		inputRefs.current[0]?.focus();
	}, []);

	const handlePaste = useCallback(
		(e: React.ClipboardEvent) => {
			e.preventDefault();
			const pastedData = e.clipboardData
				?.getData("text/plain")
				?.substring(0, numInputs);
			if (pastedData) {
				onChange(pastedData);
			}
		},
		[numInputs, onChange],
	);

	const handleKeyDown = useCallback(
		(e: React.KeyboardEvent, idx: number) => {
			if (e.key === "Backspace") {
				e.preventDefault();
				const newCode = code.substring(0, idx) + code.substring(idx + 1);
				onChange(newCode);
				if (idx > 0) {
					inputRefs.current[idx - 1]?.focus();
				}
			}
		},
		[code, onChange],
	);

	const handleInput = useCallback(
		(e: React.FormEvent<HTMLInputElement>, idx: number) => {
			const newValue = e.currentTarget.value.replace(/\D/g, "");
			if (newValue) {
				const newCode = (
					code.substring(0, idx) +
					newValue +
					code.substring(idx + newValue.length)
				).substring(0, numInputs);
				onChange(newCode);
				if (idx + 1 < numInputs) {
					inputRefs.current[idx + 1]?.focus();
				}
			}
		},
		[code, numInputs, onChange],
	);

	const handleFocus = useCallback(
		(idx: number) => {
			const i = idx > code.length ? code.length : idx;
			inputRefs.current[i]?.focus();
			inputRefs.current[i]?.select();
		},
		[code.length],
	);

	return (
		<div className="flex justify-between gap-1">
			{Array.from({ length: numInputs }).map((_, idx) => (
				<input
					key={`otp-slot-${numInputs}-${idx}`}
					ref={(el) => {
						inputRefs.current[idx] = el;
					}}
					type="text"
					maxLength={1}
					value={code[idx] || ""}
					onPaste={handlePaste}
					onKeyDown={(e) => handleKeyDown(e, idx)}
					onInput={(e) => handleInput(e, idx)}
					onFocus={() => handleFocus(idx)}
					className="h-12 w-12 p-1 text-center rounded-lg border border-border-secondary bg-white dark:bg-background-secondary text-text-dark focus:border-primary focus:ring-2 focus:ring-primary transition-all"
					autoComplete="one-time-code"
					inputMode="numeric"
					disabled={disabled}
				/>
			))}
			{name && <input type="hidden" value={code} name={name} />}
		</div>
	);
}
