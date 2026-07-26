const API_BASE_URL = '/api';

export const BOARD_CATALOG_CONTENTS_URL = 'https://api.github.com/repos/fpgadeveloper/board-repo/contents/boards';
export const BOARD_CATALOG_RAW_URL = 'https://raw.githubusercontent.com/fpgadeveloper/board-repo/main/boards';

export const EMPTY_BOARD_FORM = { name: '', ip: '', port: '5005', desc: '' };
export const EMPTY_EDIT_FORM = { name: '', ip: '', port: '', desc: '' };
export const EMPTY_UDP_LOCAL_INFO = { hostname: '---', adapter: '---', ip: '---', port: '---', mac: '---' };
export const UART_READY_LINE = { id: 'uart-ready', direction: 'system', data: 'Terminal ready. Connect to a port to begin.' };

export function apiUrl(path) {
  return `${API_BASE_URL}${path}`;
}
