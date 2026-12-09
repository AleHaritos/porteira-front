import { Component, computed, inject, signal } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideLogIn, lucideMessageCircle } from '@ng-icons/lucide';

interface ItemCard {
  titulo: string;
  texto: string;
}

interface ItemFaq {
  pergunta: string;
  resposta: string;
}

interface Modulo {
  id: string;
  nome: string;
  descricao: string;
  imagem?: string;
  alt?: string;
}

@Component({
  selector: 'app-vendas',
  imports: [RouterLink, NgIcon],
  providers: [provideIcons({ lucideCheck, lucideLogIn, lucideMessageCircle })],
  styleUrl: './vendas.css',
  templateUrl: './vendas.html',
})
export class Vendas {
  private document = inject(DOCUMENT);

  readonly ano = new Date().getFullYear();

  // ---- contato ----
  private readonly whatsappNumero = '5511975729310';

  private whatsapp(mensagem: string): string {
    return `https://wa.me/${this.whatsappNumero}?text=${encodeURIComponent(mensagem)}`;
  }

  readonly whatsappTeste = this.whatsapp('Olá! Quero começar o teste grátis de 30 dias do Porteira Gestão.');
  readonly whatsappDuvidas = this.whatsapp('Olá! Tenho dúvidas sobre o Porteira Gestão.');
  readonly whatsappAtendimento = `https://wa.me/${this.whatsappNumero}`;

  // TODO: apontar para uma página/rota própria. Hoje aponta para a página gerada.
  readonly politicaPrivacidadeUrl =
    'https://porteira-gestao-versao-ios.polishedbrioche5.chatgpt.site/politica-de-privacidade.html';

  // ---- preços ----
  readonly precoMensal = 29.9;
  readonly precoAnual = 299;
  readonly economiaAnual = 59.8;

  // ---- depoimento ----
  readonly depoimento = {
    texto: 'Criei o Porteira para ter uma visão de toda a minha propriedade em um só lugar, das contas aos manejos do dia a dia.',
    autor: 'Gabriel',
    cargo: 'Criador do Porteira Gestão',
  };

  // ---- Como funciona no dia a dia ----
  readonly exemplos: ItemCard[] = [
    {
      titulo: 'Fez uma adubação?',
      texto:
        'Registre as quantias aplicadas e vincule os custos ao talhão. Consulte todas as informações organizadas no resumo da safra.',
    },
    {
      titulo: 'Vacinou o gado?',
      texto:
        'Vincule as vacinas e a alimentação do lote a cada boi. Saiba quanto você realmente gastou com cada animal.',
    },
    {
      titulo: 'Abasteceu o trator?',
      texto:
        'Registre abastecimentos e manutenções. Vincule os custos ao serviço realizado e consulte o histórico de cada equipamento.',
    },
    {
      titulo: 'Comprou 1 kg de pregos?',
      texto:
        'Registre das pequenas às grandes compras e saiba quanto você realmente gasta em cada área da fazenda.',
    },
  ];

  // ---- O que você pode gerenciar (abas) ----
  // Só o Financeiro tem imagem por enquanto. Para as outras abas, coloque o arquivo em
  // public/vendas/ e preencha os campos "imagem" e "alt" do módulo correspondente.
  readonly modulos: Modulo[] = [
    {
      id: 'financeiro',
      nome: 'Financeiro',
      descricao:
        'Registre receitas e despesas de forma simples. Acompanhe as contas a pagar, atribua cada gasto à atividade correspondente e tenha acesso a um relatório completo.',
      imagem: 'vendas/financeiro.png',
      alt: 'Tela de Transações do Financeiro do Porteira',
    },
    {
      id: 'safras',
      nome: 'Safras',
      descricao: 'Registre cada manejo. Tenha acesso a todas as informações e ao custo de cada talhão.',
    },
    {
      id: 'animais',
      nome: 'Animais',
      descricao:
        'Registre alimentações e vacinações. Os gastos são atribuídos a cada animal do lote, mostrando exatamente quanto cada um custou.',
    },
    {
      id: 'maquinas',
      nome: 'Máquinas e equipamentos',
      descricao:
        'Registre manutenções e abastecimentos. Consulte o histórico e atribua cada gasto ao serviço realizado.',
    },
    {
      id: 'estoque',
      nome: 'Estoque',
      descricao: 'Registre entradas, saídas e acompanhe os produtos que desejar!',
    },
    {
      id: 'tarefas',
      nome: 'Tarefas',
      descricao: 'Organize as tarefas da fazenda e acompanhe o andamento de cada uma.',
    },
    {
      id: 'notas',
      nome: 'Bloco de notas',
      descricao: 'Criamos um caderno digital para você fazer suas anotações do seu jeito.',
    },
  ];

  readonly moduloAtivoId = signal('financeiro');
  readonly moduloAtivo = computed(
    () => this.modulos.find((m) => m.id === this.moduloAtivoId()) ?? this.modulos[0],
  );

  // ---- O que você vai ter ----
  readonly beneficios: string[] = [
    'Controle financeiro completo',
    'Histórico de abastecimentos e manutenções',
    'Custo real da safra',
    'Manejos e gastos por animal',
    'Calendário da fazenda',
    'Controle de tarefas',
    'Anotações no caderno digital',
  ];

  // ---- FAQ ----
  readonly faq: ItemFaq[] = [
    {
      pergunta: 'Posso usar o Porteira pelo celular?',
      resposta:
        'Sim, você consegue usar o Porteira diretamente pelo navegador do celular, mas recomendamos o uso pelo computador para uma melhor visualização.',
    },
    {
      pergunta: 'Funciona sem internet?',
      resposta: 'É necessário ter uma conexão com a internet para acessar o sistema.',
    },
    {
      pergunta: 'Preciso de treinamento pra começar a usar?',
      resposta:
        'Por ser um sistema simples e intuitivo, o Porteira não exige treinamento. Dentro da plataforma, temos vídeos explicativos de todos os módulos. Você também pode contar com a nossa ajuda pelo WhatsApp.',
    },
    {
      pergunta: 'Posso emitir nota fiscal pelo Porteira?',
      resposta:
        'No momento, o Porteira ainda não tem integração para emitir notas fiscais diretamente pelo sistema. Essa funcionalidade já está na nossa lista de desenvolvimento.',
    },
    {
      pergunta: 'O Porteira serve pra quem trabalha só com lavoura ou só com gado?',
      resposta:
        'Sim, você pode escolher o que deseja gerenciar com o Porteira: safra, gado, outros animais e até outros negócios, caso você venda algum produto na fazenda.',
    },
    {
      pergunta: 'Como recebo o acesso e como funciona o cancelamento?',
      resposta:
        'O cadastro para o teste grátis é feito pelo WhatsApp, diretamente com nossa equipe de suporte. Durante os 30 dias gratuitos, se quiser cancelar, basta deixar de usar o sistema. Nenhuma cobrança será realizada.',
    },
    {
      pergunta: 'Como funciona o teste grátis de 30 dias? Preciso cadastrar cartão?',
      resposta:
        'Entendemos que, antes de assinar, você precisa ver se o sistema se encaixa no que você precisa. Por isso, você pode usar o Porteira por 30 dias grátis, sem cadastrar cartão. Ao fim dos 30 dias, se quiser continuar usando o Porteira Gestão, você escolhe um plano e preenche as informações de pagamento.',
    },
  ];

  rolarPara(id: string, evento?: Event): void {
    evento?.preventDefault();
    this.document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  formatarValor(valor: number): string {
    return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }
}