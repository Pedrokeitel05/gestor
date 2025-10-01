import { Card } from "@/components/ui/card";
import { 
  Users, 
  MessageSquare, 
  BarChart3, 
  Shield, 
  Zap,
  Bell
} from "lucide-react";

const features = [
  {
    icon: Users,
    title: "Cadastro Completo",
    description: "Gestão completa de clientes com dados detalhados, histórico e observações personalizadas."
  },
  {
    icon: MessageSquare,
    title: "Comunicação Integrada",
    description: "WhatsApp, email e notificações automáticas. Mantenha contato constante com seus clientes."
  },
  {
    icon: BarChart3,
    title: "Relatórios Inteligentes",
    description: "Dashboard com métricas em tempo real, análises financeiras e indicadores de performance."
  },
  {
    icon: Shield,
    title: "Segurança Avançada",
    description: "Controle de acesso, auditoria completa e criptografia de dados. Seus dados sempre protegidos."
  },
  {
    icon: Zap,
    title: "Automação Inteligente",
    description: "Automatize tarefas repetitivas e foque no que realmente importa: seus clientes."
  },
  {
    icon: Bell,
    title: "Notificações em Tempo Real",
    description: "Receba alertas instantâneos sobre vencimentos, novos contatos e atualizações importantes."
  }
];

export const Features = () => {
  return (
    <section className="py-24 px-4 relative">
      <div className="container mx-auto max-w-6xl">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold mb-4 text-foreground">
            Funcionalidades Completas
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Tudo que você precisa para gerenciar seus clientes de forma profissional e eficiente
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <Card 
              key={index}
              className="p-6 bg-card border-primary/10 hover:border-primary/30 transition-all duration-300 hover:shadow-lg hover:shadow-primary/5 group"
            >
              <div className="mb-4 p-3 rounded-lg bg-primary/10 w-fit group-hover:bg-primary/20 transition-colors">
                <feature.icon className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-foreground">
                {feature.title}
              </h3>
              <p className="text-muted-foreground">
                {feature.description}
              </p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};
