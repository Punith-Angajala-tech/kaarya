import { createFileRoute } from "@tanstack/react-router";
import { workspaceHead } from "@/lib/karya";
import { reconciliationDetailQuery } from "@/lib/reconciliation";
import { ReconciliationDetailView } from "@/components/karya/reconciliation-detail";
import { useWorkerLanguage } from "@/components/karya/worker-context";
import { LoadingSkeleton } from "@/components/karya/glass";
import { WorkspaceError } from "@/components/karya/workspace";
export const Route = createFileRoute("/_worker/worker/reconciliation/$recordId")({head: () => workspaceHead("My shared work review", "Review your work differences, clarify your report, and confirm agreed work and wages with your supervisor."), loader: ({context, params}) => context.queryClient.ensureQueryData(reconciliationDetailQuery(params.recordId)), pendingComponent: LoadingSkeleton, errorComponent: WorkspaceError, component: Review});
function Review() {const {recordId} = Route.useParams();const {language} = useWorkerLanguage();return <ReconciliationDetailView recordId={recordId} language={language}/>;}