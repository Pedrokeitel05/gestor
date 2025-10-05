import { DashboardLayout } from '@/components/DashboardLayout';
import { NotificationPanel } from '@/components/notifications/NotificationPanel';
import { NotificationSettings } from '@/components/notifications/NotificationSettings';

const Notifications = () => {
  return (
    <DashboardLayout>
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Notificações</h1>
          <p className="text-muted-foreground">
            Configure e visualize suas notificações de vencimento
          </p>
        </div>

        <div className="mb-6">
          <NotificationPanel />
        </div>

        <div className="max-w-2xl">
          <NotificationSettings />
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Notifications;
