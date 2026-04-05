export function errorString(error: unknown): string {
	if (error instanceof Error) {
		return error.message;
	}
	if (typeof error === "object" && error !== null && "message" in error) {
		return String((error as { message: unknown }).message);
	}
	if (typeof error === "string") {
		return error;
	}
	return "An error occurred";
}

export function errorWrap(error: unknown, message: string): string {
	return `${message}: ${errorString(error)}`;
}
