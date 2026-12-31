const SUPABASE_URL = "https://bnvcwakatsazovmskhwa.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJudmN3YWthdHNhem92bXNraHdhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc3ODAxMzMsImV4cCI6MjExMzM1NjEzM30.xl0E2zAzt6SUDN_2QKFojj9wBZEcgTHfC81m7TwcSDY";
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const WHATSAPP_PROFISSIONAL = "5544998375875";

const params = new URLSearchParams(window.location.search);
const agendamentoId = params.get("id");
const avisoWhatsApp = document.getElementById("avisoWhatsApp");

const carregando = document.getElementById("carregando");
const conteudoAgendamento = document.getElementById("conteudoAgendamento");
const mensagemBox = document.getElementById("mensagemBox");

const infoId = document.getElementById("infoId");
const infoCliente = document.getElementById("infoCliente");
const infoServico = document.getElementById("infoServico");
const infoDataHora = document.getElementById("infoDataHora");
const infoStatus = document.getElementById("infoStatus");
const btnCancelar = document.getElementById("btnCancelar");

function exibirMensagem(texto, tipo) {
  mensagemBox.innerHTML = texto;
  mensagemBox.className = `mensagem ${tipo}`;
  mensagemBox.style.display = "block";
}

function formatarDataBrasil(dataIso) {
  if (!dataIso) return "";
  const dataObj = new Date(dataIso);
  return dataObj
    .toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
    .replace(",", " às");
}

function formatarDataGoogleAgenda(dataIso) {
  // Converte "2026-12-28T14:30:00" para "20261228T143000"
  return dataIso
    .replace(/[-:]/g, "")
    .split(".")[0];
}

function configurarBotaoGoogleAgenda(ag) {
const btn = document.getElementById("btnGoogleAgenda");
const divisoria = document.getElementById("divisoriaBotoes");
const avisoAgenda = document.getElementById("avisoGoogleAgenda");

if (!btn || !ag || ag.status === "CANCELADO" || ag.status === "CONCLUIDO") {
  if (btn) btn.style.display = "none";
  if (divisoria) divisoria.style.display = "none";
  if (avisoAgenda) avisoAgenda.style.display = "none";
  return;
}

  const nomeServico = ag.nome_servico || "Atendimento";
  const nomeCliente = ag.nome_cliente || "";
  const dataInicio = ag.data_hora_inicio;
  const dataFim = ag.data_hora_fim;

  if (!dataInicio || !dataFim) return;

  const titulo = `${nomeServico} — Studio Natieli Novais`;
  const inicio = formatarDataGoogleAgenda(dataInicio);
  const fim = formatarDataGoogleAgenda(dataFim);
  const linkConsulta = `${window.location.origin}/meu-agendamento.html?id=${encodeURIComponent(ag.id)}`;
  const detalhes = `Olá, ${nomeCliente}! Seu horário está confirmado.\n\nServiço: ${nomeServico}\nPara consultar ou cancelar: ${linkConsulta}`;

  const query = new URLSearchParams({
    action: "TEMPLATE",
    text: titulo,
    dates: `${inicio}/${fim}`,
    details: detalhes,
    ctz: "America/Sao_Paulo"
  });

  btn.href = `https://calendar.google.com/calendar/render?${query.toString()}`;
  btn.style.display = "flex";
if (divisoria) divisoria.style.display = "block";
if (avisoAgenda) avisoAgenda.style.display = "block";
}

async function carregarDetalhes() {
  if (!agendamentoId) {
    carregando.style.display = "none";
    exibirMensagem("Código de agendamento não informado no link.", "erro");
    return;
  }

  try {
    const { data: ag, error } = await sb
      .from("agendamentos")
      .select("*")
      .eq("id", agendamentoId)
      .maybeSingle();

    if (error) throw error;

    if (!ag) {
      carregando.style.display = "none";
      exibirMensagem("Agendamento não encontrado.", "erro");
      return;
    }

    carregando.style.display = "none";

    infoId.textContent = `#${ag.id}`;
    infoCliente.textContent = ag.nome_cliente;
    infoServico.textContent = ag.nome_servico;
    infoDataHora.textContent = formatarDataBrasil(ag.data_hora_inicio);
    infoStatus.textContent = ag.status;
    infoStatus.className = `status-badge status-${ag.status}`;

    if (ag.status === "CANCELADO") {
      btnCancelar.disabled = true;
      btnCancelar.textContent = "Agendamento Cancelado";
      btnCancelar.style.opacity = "0.5";
      btnCancelar.style.cursor = "not-allowed";
      if (avisoWhatsApp) avisoWhatsApp.style.display = "none";
    } else if (ag.status === "CONCLUIDO") {
      btnCancelar.disabled = true;
      btnCancelar.textContent = "Agendamento Concluído";
      btnCancelar.style.setProperty("background-color", "rgba(16, 185, 129, 0.15)", "important");
      btnCancelar.style.setProperty("color", "#34d399", "important");
      btnCancelar.style.setProperty("border-color", "rgba(16, 185, 129, 0.4)", "important");
      btnCancelar.style.setProperty("opacity", "1", "important");
      btnCancelar.style.cursor = "default";
      if (avisoWhatsApp) avisoWhatsApp.style.display = "none";
    }

    configurarBotaoGoogleAgenda(ag);
    conteudoAgendamento.style.display = "block";
  } catch (err) {
    carregando.style.display = "none";
    exibirMensagem("Erro ao conectar com o servidor.", "erro");
  }
}

const modalCancelamento = document.getElementById("modalCancelamento");
const codigoModalCancelamento = document.getElementById("codigoModalCancelamento");
const btnFecharModalCancel = document.getElementById("btnFecharModalCancel");
const btnConfirmarCancel = document.getElementById("btnConfirmarCancel");

// 1. Abre o card ao clicar em "Cancelar Agendamento"
btnCancelar.addEventListener("click", () => {
  codigoModalCancelamento.textContent = `#${agendamentoId}`;
  modalCancelamento.style.display = "flex";
});

// 2. Fecha o card ao clicar em "Voltar"
btnFecharModalCancel.addEventListener("click", () => {
  modalCancelamento.style.display = "none";
});

// 3. Executa o cancelamento ao clicar em "Sim, Cancelar"
btnConfirmarCancel.addEventListener("click", async () => {
  btnConfirmarCancel.disabled = true;
  btnConfirmarCancel.textContent = "Cancelando...";

  try {
    const { error } = await sb
      .from("agendamentos")
      .update({ status: "CANCELADO" })
      .eq("id", agendamentoId);

    if (error) throw error;

    modalCancelamento.style.display = "none";
    exibirMensagem("Agendamento cancelado com sucesso! Abrindo WhatsApp...", "sucesso");
    await carregarDetalhes();

    const cliente = document.getElementById("infoCliente").textContent;
    const servico = document.getElementById("infoServico").textContent;
    const dataHora = document.getElementById("infoDataHora").textContent;

    const aviso =
      `*AVISO DE CANCELAMENTO*\n\n` +
      `Olá! O seguinte agendamento foi cancelado:\n\n` +
      `• *Cliente:* ${cliente}\n` +
      `• *Serviço:* ${servico}\n` +
      `• *Data/Horário:* ${dataHora}\n` +
      `• *Código:* #${agendamentoId}\n\n` +
      `O horário já foi liberado no sistema.`;

    window.open(
      `https://wa.me/${WHATSAPP_PROFISSIONAL}?text=${encodeURIComponent(aviso)}`,
      "_blank"
    );
  } catch (err) {
    modalCancelamento.style.display = "none";
    exibirMensagem("Falha de conexão ao tentar cancelar.", "erro");
  } finally {
    btnConfirmarCancel.disabled = false;
    btnConfirmarCancel.textContent = "Sim, Cancelar";
  }
});

carregarDetalhes();
