import { createFileRoute } from "@tanstack/react-router";
import { workspaceHead } from "@/lib/karya";
import { reconciliationDetailQuery } from "@/lib/reconciliation";
import { ReconciliationDetailView } from "@/components/karya/reconciliation-detail";
import { LoadingSkeleton } from "@/components/karya/glass";
import { WorkspaceError } from "@/components/karya/workspace";
export const Route = createFileRoute("/_authenticated/reconciliation/$recordId")({head: () => workspaceHead("Shared work review", "Review independent reports, exact differences, clarifications, two-party confirmations and shared work receipts."), loader: ({context, params}) => context.queryClient.ensureQueryData(reconciliationDetailQuery(params.recordId)), pendingComponent: LoadingSkeleton, errorComponent: WorkspaceError, component: Review});
function Review() {const {recordId} = Route.useParams();return <ReconciliationDetailView recordId={recordId}/>;}