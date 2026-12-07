import type { Deal, DealStage } from '../types';

export const stageLabels: Record<DealStage, string> = {
  new: 'Новая',
  needs: 'Выявление потребности',
  quote_sent: 'КП отправлено',
  negotiation: 'Переговоры',
};

export const initialDeals: Deal[] = [
  {
    id: 1042,
    title: 'Оснащение нового бокса',
    company: 'ООО «АвтоДом Север»',
    inn: '7701000001',
    contactName: 'Сергей Иванов',
    contactPhone: '+7 (900) 100-10-10',
    contactEmail: 's.ivanov@avtodom.example',
    stage: 'needs',
    amount: 0,
    clientRequest: 'Открывают второй бокс: нужен двухстоечный подъёмник, шиномонтаж + балансировка, компрессор. Бюджет до 900 тыс. ₽.',
  },
  {
    id: 1043,
    title: 'Шиномонтаж к сезону',
    company: 'ИП Кузнецов А. В.',
    inn: '500100000002',
    contactName: 'Андрей Кузнецов',
    contactPhone: '+7 (900) 200-20-20',
    contactEmail: 'kuznetsov@shina.example',
    stage: 'new',
    amount: 0,
    clientRequest: 'Нужны 2 комплекта «шиномонтаж + балансировка» к сезону, просит скидку.',
  },
  {
    id: 1044,
    title: 'Диагностический пост',
    company: 'ООО «ТехЦентр Логистик»',
    inn: '7702000003',
    contactName: 'Марина Орлова',
    contactPhone: '+7 (900) 300-30-30',
    contactEmail: 'orlova@tclog.example',
    stage: 'negotiation',
    amount: 0,
    clientRequest: 'Грузовой автопарк: диагностика грузовых, стенд развал-схождения.',
  },
];
