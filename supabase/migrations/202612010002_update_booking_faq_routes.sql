update public.faqs
set answer = 'Na página de agendamento, escolha o serviço, a data e um horário disponível. A reserva fica pendente até a confirmação da barbearia.'
where question = 'Como faço para marcar um horário?'
  and answer = 'Na página de contato, escolha o serviço, a data e um horário disponível. A reserva fica pendente até a confirmação da barbearia.';

update public.faqs
set answer = 'Sim. Escolha o combo completo na página de agendamento e reserve um horário de 60 minutos.'
where question = 'Posso agendar cabelo e barba juntos?'
  and answer = 'Sim. Escolha o combo completo na página de contato e reserve um horário de 60 minutos.';
