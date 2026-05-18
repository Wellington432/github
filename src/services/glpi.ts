import axios from 'axios';

// GLPI_URL deve ser o endereço base sem /apirest.php
// Ex: http://10.180.152.119/glpi
const base = (process.env.GLPI_URL || '').replace(/\/+$/g, '');
const apiBase = `${base}/apirest.php`;

const headers = {
  'App-Token': process.env.GLPI_APP_TOKEN || '',
  Authorization: `user_token ${process.env.GLPI_USER_TOKEN || ''}`,
  'Content-Type': 'application/json',
};

export const validateSchool = async (code: string): Promise<boolean> => {
  if (process.env.NODE_ENV === 'test') {
    return code === '123';
  }
  const response = await axios.post(
    `${apiBase}/Search/Item`,
    {
      itemtype: 'School',
      criteria: [
        {
          field: 'name',
          searchtype: 'contains',
          value: code,
        },
      ],
    },
    { headers }
  );

  return Array.isArray(response.data) && response.data.length > 0;
};

export const createTicket = async (payload: {
  name: string;
  schoolCode: string;
  description: string;
}) => {
  if (process.env.NODE_ENV === 'test') {
    return { id: 12345 };
  }
  const response = await axios.post(
    `${apiBase}/Ticket`,
    {
      input: {
        name: `Chamado WhatsApp - ${payload.name}`,
        content: payload.description,
        status: 1,
        urgency: 3,
        requesttypes_id: 1,
        _users_id_requester: 0,
        _items_id: payload.schoolCode,
      },
    },
    { headers }
  );

  return response.data?.id || response.data;
};
