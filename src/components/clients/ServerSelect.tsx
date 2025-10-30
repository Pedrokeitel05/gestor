import { useEffect, useState } from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button, buttonVariants } from '@/components/ui/button';
import { Plus, Pencil, Trash2, ChevronDown } from 'lucide-react';
import { ServerFormDialog } from './ServerFormDialog';
import { ServerEditDialog } from './ServerEditDialog';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';

type Server = {
  id: string;
  name: string;
  credit_value: number;
  color: string;
};

type ServerSelectProps = {
  value: string | null;
  onValueChange: (value: string | null) => void;
};

export const ServerSelect = ({ value, onValueChange }: ServerSelectProps) => {
  const [servers, setServers] = useState<Server[]>([]);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingServer, setEditingServer] = useState<Server | null>(null);
  const [serverToDelete, setServerToDelete] = useState<Server | null>(null);

  useEffect(() => {
    fetchServers();
  }, []);

  const fetchServers = async () => {
    try {
      const { data, error } = await supabase.from('servers').select('*').order('name');
      if (error) throw error;
      setServers(data || []);
    } catch (error: any) {
      toast({
        title: 'Erro ao carregar servidores',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleSuccess = () => {
    fetchServers();
    setIsCreateDialogOpen(false);
    setIsEditDialogOpen(false);
  };

  const handleEdit = (server: Server) => {
    setEditingServer(server);
    setIsEditDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!serverToDelete) return;
    try {
      const { error } = await supabase.from('servers').delete().eq('id', serverToDelete.id);
      if (error) throw error;
      toast({
        title: 'Servidor excluído',
        description: 'O servidor foi excluído com sucesso.',
      });
      if (value === serverToDelete.id) {
        onValueChange(null);
      }
      fetchServers();
    } catch (error: any) {
      toast({
        title: 'Erro ao excluir servidor',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setServerToDelete(null);
    }
  };

  const selectedServer = servers.find((s) => s.id === value);

  return (
    <>
      <div className="flex items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="w-full justify-between font-normal">
              {selectedServer ? (
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: selectedServer.color }} />
                  <span>{selectedServer.name}</span>
                </div>
              ) : (
                <span className="text-muted-foreground">Selecione um servidor</span>
              )}
              <ChevronDown className="h-4 w-4 opacity-50" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-[var(--radix-dropdown-menu-trigger-width)]">
            <DropdownMenuItem onSelect={() => onValueChange(null)}>
              Nenhum servidor
            </DropdownMenuItem>
            {servers.map((server) => (
              <DropdownMenuItem key={server.id} onSelect={() => onValueChange(server.id)} className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: server.color }} />
                  <span>{server.name}</span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 opacity-50 hover:opacity-100 hover:text-destructive"
                  onClick={(e) => {
                    e.stopPropagation();
                    setServerToDelete(server);
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {value && (
          <Button type="button" variant="outline" size="icon" onClick={() => handleEdit(selectedServer!)}>
            <Pencil className="h-4 w-4" />
          </Button>
        )}
        <Button type="button" variant="outline" size="icon" onClick={() => setIsCreateDialogOpen(true)}>
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      <AlertDialog open={!!serverToDelete} onOpenChange={(isOpen) => !isOpen && setServerToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir o servidor "{serverToDelete?.name}"? Clientes associados a este servidor não serão excluídos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setServerToDelete(null)}>Cancelar</AlertDialogCancel>
            <AlertDialogAction className={cn(buttonVariants({ variant: 'destructive' }))} onClick={handleDelete}>
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ServerFormDialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen} onSuccess={handleSuccess} />
      <ServerEditDialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen} server={editingServer} onSuccess={handleSuccess} />
    </>
  );
};