import { createFileRoute } from "@tanstack/react-router";
import { FamilySagaRenderer } from "~/components/blocks/family-saga-renderer";
import { FamilySagaSchema } from "~/lib/ai/schemas/family-saga";
import { SAMPLE_SAGA } from "~/lib/constants/mock-data";

export const Route = createFileRoute("/_authenticated/family/")({
	component: FamilyIndexPage,
});

function FamilyIndexPage() {
	const { family } = Route.useRouteContext();

	const sagaParsed = family?.saga
		? (() => {
				try {
					return FamilySagaSchema.parse(JSON.parse(family.saga));
				} catch {
					return null;
				}
			})()
		: null;

	const isPreview = sagaParsed === null;
	const displaySaga = sagaParsed ?? SAMPLE_SAGA;

	return (
		<div className="min-h-screen overflow-y-auto">
			<FamilySagaRenderer
				saga={displaySaga}
				familyName={family?.name}
				isPreview={isPreview}
			/>
		</div>
	);
}
