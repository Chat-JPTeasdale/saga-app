import type { ButtonHTMLAttributes } from "react";
import { cn } from "~/lib/utils";

type ButtonVariant =
	| "default"
	| "destructive"
	| "outline"
	| "secondary"
	| "ghost"
	| "link";
type ButtonSize = "default" | "sm" | "lg" | "icon";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	variant?: ButtonVariant;
	size?: ButtonSize;
}

const variantClasses: Record<ButtonVariant, string> = {
	default: "bg-primary text-background hover:bg-primary-hover",
	destructive: "bg-red-600 text-white hover:bg-red-700",
	outline: "border border-border bg-transparent hover:bg-accent",
	secondary: "bg-secondary text-background hover:bg-secondary/80",
	ghost: "hover:bg-accent",
	link: "text-primary underline-offset-4 hover:underline",
};

const sizeClasses: Record<ButtonSize, string> = {
	default: "h-10 px-4 py-2",
	sm: "h-9 rounded-md px-3 text-sm",
	lg: "h-11 rounded-md px-8",
	icon: "h-10 w-10",
};

export function Button({
	className,
	variant = "default",
	size = "default",
	...props
}: ButtonProps) {
	return (
		<button
			type="button"
			className={cn(
				"ring-offset-background focus-visible:ring-ring inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 gap-2 cursor-pointer",
				variantClasses[variant],
				sizeClasses[size],
				className,
			)}
			{...props}
		/>
	);
}
