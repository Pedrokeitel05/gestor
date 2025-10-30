import { DashboardLayout } from '@/components/DashboardLayout';
import { NotificationPanel } from '@/components/notifications/NotificationPanel';

const Notifications = () => {
  return (
    <DashboardLayout>
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Notificações</h1>
          <p className="text-muted-foreground">
            Visualize aqui os seus alertas de vencimento ativos.
          </p>
        </div>

        <div className="mb-6">
          <NotificationPanel />
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Notifications;