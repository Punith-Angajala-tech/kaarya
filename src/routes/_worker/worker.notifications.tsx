import { createFileRoute } from "@tanstack/react-router";
import { workspaceHead } from "@/lib/karya";
import { notificationQuery } from "@/lib/notifications";
import { NotificationCentre } from "@/components/karya/notification-centre";
import { useWorkerLanguage } from "@/components/karya/worker-context";
import { LoadingSkeleton } from "@/components/karya/glass";
import { WorkspaceError } from "@/components/karya/workspace";
export const Route=createFileRoute("/_worker/worker/notifications")({head:()=>workspaceHead("My notifications","Your private KARYA attendance, clarification, receipt and payment notifications."),loader:({context})=>context.queryClient.ensureQueryData(notificationQuery()),pendingComponent:LoadingSkeleton,errorComponent:WorkspaceError,component:Notifications});
function Notifications(){const {language}=useWorkerLanguage();return <NotificationCentre worker language={language}/>;}