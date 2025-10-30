import { Client } from '@/pages/Clients';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Edit, Trash2, Bell } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

type ClientListProps = {
  clients: Client[];
  isLoading: boolean;
  onEdit: (client: Client) => void;
  onDelete: (clientId: string) => void;
  onNotificationSettings: (client: Client) => void;
};

const statusLabels = {
  active: 'Ativo',
  inactive: 'Inativo',
  blocked: 'Bloqueado',
};

const statusVariants = {
  active: 'default',
  inactive: 'secondary',
  blocked: 'destructive',
} as const;

export const ClientList = ({ clients, isLoading, onEdit, onDelete, onNotificationSettings }: ClientListProps) => {
  if (isLoading) {
    return <div className="flex justify-center py-8"><div className="animate-pulse text-muted-foreground">Carregando clientes...</div></div>;
  }

  if (clients.length === 0) {
    return <div className="text-center py-12"><p className="text-muted-foreground text-lg mb-2">Nenhum cliente cadastrado</p><p className="text-muted-foreground text-sm">Clique em "Novo Cliente" para começar</p></div>;
  }

  return (
    <div className="rounded-md border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nome</TableHead>
            <TableHead>WhatsApp</TableHead>
            <TableHead>Servidor</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Plano (Valor)</TableHead>
            <TableHead>Pontos</TableHead>
            <TableHead className="text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {clients.map((client) => (
            <TableRow key={client.id}>
              <TableCell className="font-medium">{client.name}</TableCell>
              <TableCell>{client.whatsapp}</TableCell>
              <TableCell>
                {client.server ? (
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: client.server.color }} />
                    <span>{client.server.name}</span>
                  </div>
                ) : (
                  <span className="text-muted-foreground">-</span>
                )}
              </TableCell>
              <TableCell><Badge variant={statusVariants[client.status]}>{statusLabels[client.status]}</Badge></TableCell>
              <TableCell>{client.plan_value ? `R$ ${client.plan_value.toFixed(2)}` : '-'}</TableCell>
              <TableCell>{client.points}</TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="icon" onClick={() => onNotificationSettings(client)}>
                    <Bell className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => onEdit(client)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="ghost" size="icon"><Trash2 className="h-4 w-4" /></Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
                        <AlertDialogDescription>Tem certeza que deseja excluir o cliente {client.name}? Esta ação não pode ser desfeita.</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={() => onDelete(client.id)}>Excluir</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};