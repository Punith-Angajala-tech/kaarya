import { createFileRoute } from "@tanstack/react-router";
import { workspaceHead } from "@/lib/karya";
import { notificationQuery } from "@/lib/notifications";
import { NotificationCentre } from "@/components/karya/notification-centre";
import { LoadingSkeleton } from "@/components/karya/glass";
import { WorkspaceError } from "@/components/karya/workspace";
export const Route=createFileRoute("/_authenticated/notifications")({head:()=>workspaceHead("Notifications","Your KARYA saved project, invitation, worker access, reconciliation and payment alerts with read status."),loader:({context})=>context.queryClient.ensureQueryData(notificationQuery()),pendingComponent:LoadingSkeleton,errorComponent:WorkspaceError,component:()=> <NotificationCentre/>});