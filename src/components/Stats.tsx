export const Stats = () => {
  const stats = [
    { value: "10k+", label: "Clientes Gerenciados" },
    { value: "99.9%", label: "Uptime Garantido" },
    { value: "24/7", label: "Suporte Disponível" },
    { value: "50+", label: "Recursos Integrados" }
  ];

  return (
    <section className="py-20 px-4 bg-card/50 border-y border-primary/10">
      <div className="container mx-auto max-w-6xl">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat, index) => (
            <div key={index} className="text-center">
              <div className="text-4xl md:text-5xl font-bold text-transparent bg-gradient-to-r from-primary to-accent bg-clip-text mb-2">
                {stat.value}
              </div>
              <div className="text-muted-foreground">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
