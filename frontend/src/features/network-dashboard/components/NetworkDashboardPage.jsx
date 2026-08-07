import { useEffect, useRef, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import {
  AddDiscoveredBoardDialog,
  DeleteBoardDialog,
  EditBoardDialog,
  ToastStack,
} from './DashboardOverlays.jsx';
import DashboardSidebar from './DashboardSidebar.jsx';
import DhcpDiscoveryView from './views/DhcpDiscoveryView.jsx';
import FpgaBoardsView from './views/FpgaBoardsView.jsx';
import PingDiagnosticsView from './views/PingDiagnosticsView.jsx';
import UartTerminalView from './views/UartTerminalView.jsx';
import UdpMonitorView from './views/UdpMonitorView.jsx';
import {
  createTheme,
  FONT,
  layoutTransition,
} from '../lib/dashboardTheme.js';
import {
  isValidIpv4,
  nextId,
  parseBoardMarkdown,
  validateBoardDetails,
} from '../lib/dashboardUtils.js';
import {
  apiUrl,
  BOARD_CATALOG_CONTENTS_URL,
  BOARD_CATALOG_RAW_URL,
  EMPTY_BOARD_FORM,
  EMPTY_EDIT_FORM,
  EMPTY_UDP_LOCAL_INFO,
  UART_READY_LINE,
} from '../lib/dashboardConfig.js';
import '../styles/dashboard.css';

export default function NetworkDashboard() {
  const [isDark, setIsDark] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [view, setView] = useState('fpga');
  const [infoOpen, setInfoOpen] = useState({ fpga: false, udp: false, tcp: false, icmp: false, uart: false, dhcp: false });
  function toggleInfo(key) { setInfoOpen(prev => ({ ...prev, [key]: !prev[key] })); }

  const [toasts, setToasts] = useState([]);
  function showToast(message, type = 'success') {
    const id = nextId();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 2600);
  }

  const [boards, setBoards] = useState([]);
  const [monitored, setMonitored] = useState(0);
  const [form, setForm] = useState(EMPTY_BOARD_FORM);
  const [editingIndex, setEditingIndex] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY_EDIT_FORM);
  const [deleteIndex, setDeleteIndex] = useState(null);
  const [boardFlashId, setBoardFlashId] = useState(null);
  const [boardConnectingId, setBoardConnectingId] = useState(null);

  const [catalogOpen, setCatalogOpen] = useState(false);
  const [catalogVendors, setCatalogVendors] = useState([]);
  const [catalogVendor, setCatalogVendor] = useState('');
  const [catalogBoards, setCatalogBoards] = useState([]);
  const [catalogBoardFile, setCatalogBoardFile] = useState('');
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [catalogError, setCatalogError] = useState('');

  async function openCatalog() {
    const next = !catalogOpen;
    setCatalogOpen(next);
    if (next && catalogVendors.length === 0) {
      setCatalogLoading(true);
      setCatalogError('');
      try {
        const res = await fetch(BOARD_CATALOG_CONTENTS_URL);
        if (!res.ok) throw new Error('Board catalog request failed');
        const data = await res.json();
        setCatalogVendors(data.filter(d => d.type === 'dir').map(d => d.name).sort());
      } catch {
        setCatalogError("Couldn't reach the board catalog. Check your connection and try again.");
      }
      setCatalogLoading(false);
    }
  }

  async function loadCatalogBoards(vendor) {
    setCatalogVendor(vendor);
    setCatalogBoardFile('');
    setCatalogBoards([]);
    if (!vendor) return;
    setCatalogLoading(true);
    setCatalogError('');
    try {
      const res = await fetch(`${BOARD_CATALOG_CONTENTS_URL}/${vendor}`);
      if (!res.ok) throw new Error('Board catalog request failed');
      const data = await res.json();
      setCatalogBoards(data.filter(d => d.type === 'file' && d.name.endsWith('.md')).map(d => d.name).sort());
    } catch {
      setCatalogError("Couldn't load boards for that vendor.");
    }
    setCatalogLoading(false);
  }

  async function useCatalogBoard() {
    if (!catalogVendor || !catalogBoardFile) return;
    setCatalogLoading(true);
    setCatalogError('');
    try {
      const res = await fetch(`${BOARD_CATALOG_RAW_URL}/${catalogVendor}/${catalogBoardFile}`);
      if (!res.ok) throw new Error('Board details request failed');
      const text = await res.text();
      const parsed = parseBoardMarkdown(text);
      setForm(f => ({ ...f, name: parsed.name || f.name, desc: parsed.summary || f.desc }));
      showToast(`Loaded specs for ${parsed.name || catalogBoardFile}`);
    } catch {
      showToast("Couldn't load that board's details", 'error');
    }
    setCatalogLoading(false);
  }

  const [packets, setPackets] = useState([]);
  const [paused, setPaused] = useState(false);
  const [destPort, setDestPort] = useState('5005');
  const [payload, setPayload] = useState('Hello FPGA!');
  const [filter, setFilter] = useState('');
  const [packetFlashId, setPacketFlashId] = useState(null);
  const [selectedPacketId, setSelectedPacketId] = useState(null);
  const [udpSessionId, setUdpSessionId] = useState('');
  const [udpLocalInfo, setUdpLocalInfo] = useState(EMPTY_UDP_LOCAL_INFO);
  const [udpBoardMac, setUdpBoardMac] = useState('---');
  const [udpSending, setUdpSending] = useState(false);
  const udpLastSequenceRef = useRef(0);

  const [tcpPackets, setTcpPackets] = useState([]);
  const [tcpPaused, setTcpPaused] = useState(false);
  const [tcpDestPort, setTcpDestPort] = useState('5005');
  const [tcpPayload, setTcpPayload] = useState('Hello FPGA!');
  const [tcpFilter, setTcpFilter] = useState('');
  const [tcpPacketFlashId, setTcpPacketFlashId] = useState(null);
  const [tcpSelectedPacketId, setTcpSelectedPacketId] = useState(null);
  const [tcpSessionId, setTcpSessionId] = useState('');
  const [tcpLocalInfo, setTcpLocalInfo] = useState(EMPTY_UDP_LOCAL_INFO);
  const [tcpBoardMac, setTcpBoardMac] = useState('---');
  const [tcpSending, setTcpSending] = useState(false);
  const tcpLastSequenceRef = useRef(0);

  const [dhcpDiscovering, setDhcpDiscovering] = useState(false);
  const [dhcpListenerState, setDhcpListenerState] = useState('stopped');
  const [dhcpLeases, setDhcpLeases] = useState([]);
  const [dhcpError, setDhcpError] = useState('');
  const [dhcpSubnet, setDhcpSubnet] = useState('');
  const [dhcpInterface, setDhcpInterface] = useState('');
  const [discoveredBoardDraft, setDiscoveredBoardDraft] = useState(null);

  const [icmpTarget, setIcmpTarget] = useState('');
  const [icmpBoardChoice, setIcmpBoardChoice] = useState('custom');
  const [icmpResults, setIcmpResults] = useState([]);
  const [isPinging, setIsPinging] = useState(false);

  const [uartConnected, setUartConnected] = useState(false);
  const [uartPorts, setUartPorts] = useState([]);
  const [uartPort, setUartPort] = useState('');
  const [uartBaud, setUartBaud] = useState('115200');
  const [uartLineEnding, setUartLineEnding] = useState('crlf');
  const [uartLines, setUartLines] = useState([UART_READY_LINE]);
  const [uartInput, setUartInput] = useState('');
  const [uartSessionId, setUartSessionId] = useState('');
  const [uartConnecting, setUartConnecting] = useState(false);
  const uartLastSequenceRef = useRef(0);
  const uartEndRef = useRef(null);

  const theme = createTheme(isDark);

  const board = boards[monitored] || null;
  const udpBoardId = board?.id;
  const udpBoardIp = board?.ip;
  const udpBoardPort = board?.port;
  const udpBoardStatus = board?.status;

  function addBoard() {
    const validationError = validateBoardDetails(form);
    if (validationError) {
      showToast(validationError, 'error');
      return;
    }
    const id = nextId();
    const newBoard = {
      ...form,
      name: form.name.trim(),
      ip: form.ip.trim(),
      id,
      port: String(Number(form.port || '5005')),
      status: 'offline',
    };
    setBoards([...boards, newBoard]);
    showToast(`${newBoard.name} added. Click Connect when it is ready.`);
    setForm({ ...EMPTY_BOARD_FORM });
    setBoardFlashId(id);
    setTimeout(() => setBoardFlashId(null), 1200);
  }
  async function toggleStatus(i) {
    const b = boards[i];
    if (!b || boardConnectingId) return;
    if (b.status === 'online') {
      setBoards(current => current.map(item => item.id === b.id ? { ...item, status: 'offline' } : item));
      showToast(`${b.name} disconnected`);
      return;
    }

    const validationError = validateBoardDetails(b);
    if (validationError) {
      showToast(validationError, 'error');
      return;
    }

    setBoardConnectingId(b.id);
    try {
      const response = await fetch(apiUrl('/boards/connect'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target_ip: b.ip }),
      });
      const data = await response.json();
      if (!response.ok || !data.connected) throw new Error(data.detail || 'Board is not reachable');
      setBoards(current => current.map(item => item.id === b.id ? {
        ...item,
        status: 'online',
        mac: data.mac || item.mac,
      } : item));
      showToast(`${b.name} connected`);
    } catch (error) {
      setBoards(current => current.map(item => item.id === b.id ? { ...item, status: 'offline' } : item));
      showToast(error.message || `${b.name} is not reachable`, 'error');
    } finally {
      setBoardConnectingId(null);
    }
  }
  function monitorBoard(i) {
    if (boards[i].status !== 'online') {
      showToast('Connect to the board before opening its UDP monitor', 'error');
      return;
    }
    setMonitored(i);
    setDestPort(boards[i].port);
    setView('udp');
  }
  function monitorTcpBoard(i) {
    if (boards[i].status !== 'online') {
      showToast('Connect to the board before opening its TCP monitor', 'error');
      return;
    }
    setMonitored(i);
    setTcpDestPort(boards[i].port);
    setView('tcp');
  }
  function openEdit(i) {
    setEditingIndex(i);
    setEditForm({ name: boards[i].name, ip: boards[i].ip, port: boards[i].port, desc: boards[i].desc || '' });
  }
  function saveEdit() {
    const validationError = validateBoardDetails(editForm);
    if (validationError) {
      showToast(validationError, 'error');
      return;
    }
    const original = boards[editingIndex];
    const nextIp = editForm.ip.trim();
    const nextPort = String(Number(editForm.port || '5005'));
    const networkChanged = original.ip !== nextIp || String(original.port) !== nextPort;
    setBoards(boards.map((b, idx) => idx === editingIndex ? {
      ...b,
      ...editForm,
      name: editForm.name.trim(),
      ip: nextIp,
      port: nextPort,
      status: networkChanged ? 'offline' : b.status,
      mac: original.ip === nextIp ? b.mac : undefined,
    } : b));
    showToast(networkChanged ? 'Board updated. Reconnect to verify its new address.' : 'Board updated');
    setEditingIndex(null);
  }
  function cancelEdit() { setEditingIndex(null); }
  function confirmDelete() {
    if (deleteIndex === null) return;
    const removed = boards[deleteIndex];
    setBoards(boards.filter((_, idx) => idx !== deleteIndex));
    setMonitored(prev => {
      if (deleteIndex < prev) return prev - 1;
      if (deleteIndex === prev) return 0;
      return prev;
    });
    showToast(`${removed.name} removed`, 'error');
    setDeleteIndex(null);
  }
  function cancelDelete() { setDeleteIndex(null); }

  function appendUdpPackets(incoming, sessionId, advanceCursor = true) {
    if (!incoming.length) return;
    const rows = incoming.map(packet => ({
      id: `udp-${sessionId}-${packet.sequence}`,
      sequence: packet.sequence,
      t: packet.time,
      dir: packet.direction,
      src: packet.source,
      dst: packet.destination,
      size: packet.size,
      payload: packet.payload,
    }));
    if (advanceCursor) {
      udpLastSequenceRef.current = Math.max(
        udpLastSequenceRef.current,
        ...incoming.map(packet => packet.sequence),
      );
    }
    setPackets(previous => {
      const existing = new Set(previous.map(packet => packet.id));
      const fresh = rows.filter(packet => !existing.has(packet.id));
      return [...previous, ...fresh].sort((left, right) => left.sequence - right.sequence);
    });
  }

  async function sendPacket() {
    if (paused || udpSending) return;
    if (!udpSessionId) {
      showToast('UDP monitor is still connecting', 'error');
      return;
    }
    const targetPort = Number(destPort);
    if (!Number.isInteger(targetPort) || targetPort < 1 || targetPort > 65535) {
      showToast('Enter a valid UDP port', 'error');
      return;
    }
    if (!payload.trim()) {
      showToast('Payload cannot be empty', 'error');
      return;
    }
    if (new TextEncoder().encode(payload).length > 1024) {
      showToast('Payload exceeds 1,024 bytes', 'error');
      return;
    }

    setUdpSending(true);
    try {
      const response = await fetch(apiUrl('/udp/send'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: udpSessionId,
          message: payload,
          target_port: targetPort,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'UDP send failed');
      if (data.board_mac) setUdpBoardMac(data.board_mac);
      appendUdpPackets([data.packet], udpSessionId, false);
      const id = `udp-${udpSessionId}-${data.packet.sequence}`;
      setSelectedPacketId(id);
      setPacketFlashId(id);
      setTimeout(() => setPacketFlashId(null), 1200);
      showToast(`Packet sent to ${board.ip}:${destPort}`);
    } catch (error) {
      showToast(error.message || 'UDP send failed', 'error');
    } finally {
      setUdpSending(false);
    }
  }

  function appendTcpPackets(incoming, sessionId, advanceCursor = true) {
    if (!incoming.length) return;
    const rows = incoming.map(packet => ({
      id: `tcp-${sessionId}-${packet.sequence}`,
      sequence: packet.sequence,
      t: packet.time,
      dir: packet.direction,
      src: packet.source,
      dst: packet.destination,
      size: packet.size,
      payload: packet.payload,
    }));
    if (advanceCursor) {
      tcpLastSequenceRef.current = Math.max(
        tcpLastSequenceRef.current,
        ...incoming.map(packet => packet.sequence),
      );
    }
    setTcpPackets(previous => {
      const existing = new Set(previous.map(packet => packet.id));
      const fresh = rows.filter(packet => !existing.has(packet.id));
      return [...previous, ...fresh].sort((left, right) => left.sequence - right.sequence);
    });
  }

  async function sendTcpData() {
    if (tcpPaused || tcpSending) return;
    if (!tcpSessionId) {
      showToast('TCP monitor is not connected', 'error');
      return;
    }
    if (!tcpPayload.trim()) {
      showToast('Payload cannot be empty', 'error');
      return;
    }
    if (new TextEncoder().encode(tcpPayload).length > 4096) {
      showToast('Payload exceeds 4,096 bytes', 'error');
      return;
    }

    setTcpSending(true);
    try {
      const response = await fetch(apiUrl('/tcp/send'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: tcpSessionId,
          message: tcpPayload,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'TCP send failed');
      if (data.board_mac) setTcpBoardMac(data.board_mac);
      appendTcpPackets([data.packet], tcpSessionId, false);
      const id = `tcp-${tcpSessionId}-${data.packet.sequence}`;
      setTcpSelectedPacketId(id);
      setTcpPacketFlashId(id);
      setTimeout(() => setTcpPacketFlashId(null), 1200);
      showToast(`Data sent to ${board.ip}:${tcpDestPort}`);
    } catch (error) {
      showToast(error.message || 'TCP send failed', 'error');
    } finally {
      setTcpSending(false);
    }
  }

  function approveDhcpLease(lease) {
    if (!isValidIpv4(lease.ip)) {
      showToast('Wait for DHCP to assign this board an IP address', 'error');
      return;
    }
    setDiscoveredBoardDraft({
      name: lease.hostname === 'unknown' ? '' : lease.hostname,
      ip: lease.ip,
      mac: lease.mac,
      port: '5005',
      desc: `Found automatically (${lease.vendor})`,
      leaseId: lease.id,
    });
  }

  function confirmDiscoveredBoard() {
    if (!discoveredBoardDraft) return;
    const validationError = validateBoardDetails(discoveredBoardDraft);
    if (validationError) {
      showToast(validationError, 'error');
      return;
    }

    const newBoard = {
      id: nextId(),
      name: discoveredBoardDraft.name.trim(),
      ip: discoveredBoardDraft.ip,
      mac: discoveredBoardDraft.mac,
      port: String(Number(discoveredBoardDraft.port || '5005')),
      desc: discoveredBoardDraft.desc,
      status: 'offline',
    };
    setBoards(current => [...current, newBoard]);
    setDhcpLeases(current => current.map(lease => lease.id === discoveredBoardDraft.leaseId ? { ...lease, status: 'active' } : lease));
    setBoardFlashId(newBoard.id);
    setTimeout(() => setBoardFlashId(null), 1200);
    setDiscoveredBoardDraft(null);
    setView('fpga');
    showToast(`${newBoard.name} added as a board`);
  }

  function updateDhcpDevices(devices) {
    setDhcpLeases(previous => {
      const existingByMac = new Map(previous.map(device => [device.mac, device]));
      return devices.map(device => {
        const existing = existingByMac.get(device.mac);
        return {
          ...device,
          id: existing?.id || nextId(),
          status: existing?.status === 'active' ? 'active' : 'pending',
        };
      });
    });
  }

  function applyDhcpStatus(data) {
    setDhcpListenerState(data.state || (data.listening ? 'active' : data.paused ? 'paused' : 'stopped'));
    setDhcpInterface(data.interface || '');
    if (data.network) setDhcpSubnet(data.network);
  }

  async function startDhcpListener(restart = false) {
    setDhcpDiscovering(true);
    setDhcpError('');
    try {
      const response = await fetch(apiUrl('/dhcp/listener'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restart })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Could not start DHCP listener');
      if (restart) setDhcpLeases([]);
      applyDhcpStatus(data);
      showToast(data.message || 'Listening for DHCP traffic');
    } catch (error) {
      setDhcpListenerState('stopped');
      setDhcpError(error.message || 'Could not start DHCP discovery.');
      showToast(error.message || 'DHCP listener failed', 'error');
    } finally {
      setDhcpDiscovering(false);
    }
  }

  async function changeDhcpListener(action) {
    setDhcpDiscovering(true);
    setDhcpError('');
    try {
      const response = await fetch(apiUrl(action === 'stop' ? '/dhcp/listener' : `/dhcp/listener/${action}`), {
        method: action === 'stop' ? 'DELETE' : 'POST',
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || `Could not ${action} DHCP listener`);
      applyDhcpStatus(data);
      showToast(data.message || `DHCP listener ${action === 'stop' ? 'stopped' : `${action}d`}`);
    } catch (error) {
      setDhcpError(error.message || `Could not ${action} DHCP listener.`);
      showToast(error.message || 'DHCP listener action failed', 'error');
    } finally {
      setDhcpDiscovering(false);
    }
  }

  function pickIcmpBoard(value) {
    setIcmpBoardChoice(value);
    if (value !== 'custom') {
      const b = boards.find(bd => bd.id === value);
      if (b) setIcmpTarget(b.ip);
    }
  }

  async function runIcmpDiagnostic() {
    if (isPinging || !icmpTarget) return;
    setIsPinging(true);
    setIcmpResults([]);

    try {
      const response = await fetch(apiUrl('/ping'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: icmpTarget, count: 4 }),
      });
      const data = await response.json();

      if (data.success && data.latencies.length > 0) {
        let count = 0;
        const showNextReply = () => {
          if (count >= data.latencies.length) {
            setIsPinging(false);
            showToast('Ping test complete');
            return;
          }
          const latency = data.latencies[count];
          setIcmpResults(previous => [...previous, `Reply from ${icmpTarget} — took ${latency}ms`]);
          count += 1;
          setTimeout(showNextReply, 400);
        };
        showNextReply();
      } else {
        setIcmpResults([data.message || data.detail || 'Host unreachable']);
        setIsPinging(false);
        showToast('Ping failed', 'error');
      }
    } catch {
      setIcmpResults(['Error connecting to backend API (is it running?)']);
      setIsPinging(false);
      showToast('Backend connection error', 'error');
    }
  }

  function appendUartEvents(incoming, sessionId, advanceCursor = true) {
    if (!incoming.length) return;
    if (advanceCursor) {
      uartLastSequenceRef.current = Math.max(
        uartLastSequenceRef.current,
        ...incoming.map(event => event.sequence),
      );
    }
    const entries = incoming.map(event => ({
      id: `uart-${sessionId}-${event.sequence}`,
      direction: event.direction,
      data: event.data,
    }));
    setUartLines(previous => {
      const existing = new Set(previous.map(entry => entry.id));
      return [...previous, ...entries.filter(entry => !existing.has(entry.id))];
    });
  }

  async function refreshUartPorts(showErrors = true) {
    try {
      const response = await fetch(apiUrl('/uart/ports'));
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Could not list serial ports');
      setUartPorts(data.ports);
      setUartPort(current => {
        if (data.ports.some(port => port.device === current)) return current;
        return data.ports[0]?.device || '';
      });
    } catch (error) {
      if (showErrors) showToast(error.message || 'Could not list serial ports', 'error');
    }
  }

  async function toggleUartConnection() {
    if (uartConnecting) return;
    setUartConnecting(true);
    if (uartConnected) {
      const closingSession = uartSessionId;
      try {
        await fetch(apiUrl(`/uart/session/${closingSession}`), { method: 'DELETE' });
      } finally {
        setUartSessionId('');
        setUartConnected(false);
        setUartLines(prev => [...prev, { id: nextId(), direction: 'system', data: `Disconnected from ${uartPort}.` }]);
        showToast(`Disconnected from ${uartPort}`);
        setUartConnecting(false);
      }
      return;
    }

    if (!uartPort) {
      showToast('No serial port is available', 'error');
      setUartConnecting(false);
      return;
    }
    try {
      const response = await fetch(apiUrl('/uart/session'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ port: uartPort, baudrate: Number(uartBaud) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || `Could not open ${uartPort}`);
      uartLastSequenceRef.current = 0;
      setUartSessionId(data.session_id);
      setUartConnected(true);
      setUartLines(prev => [...prev, { id: nextId(), direction: 'system', data: `Connected to ${uartPort} at ${uartBaud} baud (${data.settings}).` }]);
      showToast(`Connected to ${uartPort}`);
    } catch (error) {
      showToast(error.message || `Could not open ${uartPort}`, 'error');
    } finally {
      setUartConnecting(false);
    }
  }

  async function sendUartCommand() {
    if (!uartConnected || !uartSessionId) return;
    const endings = { none: '', cr: '\r', lf: '\n', crlf: '\r\n' };
    const dataToSend = uartInput + endings[uartLineEnding];
    if (!dataToSend) return;
    try {
      const response = await fetch(apiUrl('/uart/send'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: uartSessionId, data: dataToSend }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'UART send failed');
      appendUartEvents([data.event], uartSessionId, false);
      setUartInput('');
    } catch (error) {
      showToast(error.message || 'UART send failed', 'error');
    }
  }
  function clearUart() { setUartLines([]); }

  useEffect(() => {
    async function fetchLocalSubnet() {
      try {
        const response = await fetch(apiUrl('/dhcp/local-subnet'));
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail || 'Could not detect the local network');
        if (data.subnet) {
          setDhcpSubnet(data.subnet);
        }
      } catch (error) {
        setDhcpError(error.message || 'Could not detect the local network.');
        console.error('Failed to fetch local subnet:', error);
      }
    }
    fetchLocalSubnet();
  }, []);

  useEffect(() => {
    if (view !== 'dhcp') return undefined;

    let stopped = false;
    let timer;

    async function pollDhcpDevices() {
      try {
        const response = await fetch(apiUrl('/dhcp/devices'));
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail || 'Could not read DHCP devices');
        if (!stopped) {
          applyDhcpStatus(data);
          updateDhcpDevices(data.devices || []);
          setDhcpError(data.error || '');
        }
      } catch (error) {
        if (!stopped) {
          setDhcpListenerState('stopped');
          setDhcpError(error.message || 'Could not read DHCP devices.');
        }
      }
      if (!stopped) timer = setTimeout(pollDhcpDevices, 500);
    }

    pollDhcpDevices();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [view]);

  useEffect(() => {
    if (view !== 'udp' || !udpBoardId || udpBoardStatus !== 'online') return undefined;

    let cancelled = false;
    let openedSessionId = '';
    udpLastSequenceRef.current = 0;
    setPackets([]);
    setSelectedPacketId(null);
    setUdpSessionId('');
    setUdpLocalInfo({ ...EMPTY_UDP_LOCAL_INFO });
    setUdpBoardMac(board.mac || 'Resolving...');

    async function openUdpMonitor() {
      try {
        const response = await fetch(apiUrl('/udp/session'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ target_ip: udpBoardIp, target_port: Number(udpBoardPort) }),
        });
        const data = await response.json();
        if (!response.ok) {
          if (response.status === 409) {
            setBoards(current => current.map(item => item.id === udpBoardId ? { ...item, status: 'offline' } : item));
          }
          throw new Error(data.detail || 'Could not open UDP monitor');
        }
        openedSessionId = data.session_id;
        if (cancelled) {
          fetch(apiUrl(`/udp/session/${openedSessionId}`), { method: 'DELETE' }).catch(() => {});
          return;
        }
        setUdpSessionId(openedSessionId);
        setUdpBoardMac(data.board_mac || board.mac || 'N/A');
        setUdpLocalInfo({
          hostname: data.hostname,
          adapter: data.adapter || 'N/A',
          ip: data.computer_ip || data.local_ip,
          port: data.local_port,
          mac: data.computer_mac || 'N/A',
        });
      } catch (error) {
        if (!cancelled) showToast(error.message || 'Could not open UDP monitor', 'error');
      }
    }

    openUdpMonitor();
    return () => {
      cancelled = true;
      if (openedSessionId) {
        setUdpSessionId(current => current === openedSessionId ? '' : current);
        fetch(apiUrl(`/udp/session/${openedSessionId}`), { method: 'DELETE' }).catch(() => {});
      }
    };
  }, [view, udpBoardId, udpBoardIp, udpBoardPort, udpBoardStatus, board?.mac]);

  useEffect(() => {
    if (view !== 'udp' || !udpSessionId || paused) return undefined;

    const sessionId = udpSessionId;
    let stopped = false;
    let timer;
    let controller;
    async function pollUdpPackets() {
      try {
        controller = new AbortController();
        const response = await fetch(
          apiUrl(`/udp/packets/${sessionId}?after=${udpLastSequenceRef.current}`),
          { signal: controller.signal },
        );
        const data = await response.json();
        if (response.status === 404) {
          stopped = true;
          setUdpSessionId(current => current === sessionId ? '' : current);
          return;
        }
        if (!response.ok) throw new Error(data.detail || 'UDP monitor stopped');
        if (!stopped) appendUdpPackets(data.packets, sessionId);
      } catch (error) {
        if (!stopped && error.name !== 'AbortError') {
          showToast(error.message || 'UDP monitor connection failed', 'error');
        }
      }
      if (!stopped) timer = setTimeout(pollUdpPackets, 400);
    }

    pollUdpPackets();
    return () => {
      stopped = true;
      clearTimeout(timer);
      controller?.abort();
    };
  }, [view, udpSessionId, paused]);

  useEffect(() => {
    if (view !== 'tcp' || !udpBoardId || udpBoardStatus !== 'online') return undefined;

    let cancelled = false;
    let openedSessionId = '';
    tcpLastSequenceRef.current = 0;
    setTcpPackets([]);
    setTcpSelectedPacketId(null);
    setTcpSessionId('');
    setTcpDestPort(String(udpBoardPort));
    setTcpLocalInfo({ ...EMPTY_UDP_LOCAL_INFO });
    setTcpBoardMac(board.mac || 'Resolving...');

    async function openTcpMonitor() {
      try {
        const response = await fetch(apiUrl('/tcp/session'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ target_ip: udpBoardIp, target_port: Number(udpBoardPort) }),
        });
        const data = await response.json();
        if (!response.ok) {
          if (response.status === 409) {
            setBoards(current => current.map(item => item.id === udpBoardId ? { ...item, status: 'offline' } : item));
          }
          throw new Error(data.detail || 'Could not open TCP monitor');
        }
        openedSessionId = data.session_id;
        if (cancelled) {
          fetch(apiUrl(`/tcp/session/${openedSessionId}`), { method: 'DELETE' }).catch(() => {});
          return;
        }
        setTcpSessionId(openedSessionId);
        setTcpBoardMac(data.board_mac || board.mac || 'N/A');
        setTcpLocalInfo({
          hostname: data.hostname,
          adapter: data.adapter || 'N/A',
          ip: data.computer_ip || data.local_ip,
          port: data.local_port,
          mac: data.computer_mac || 'N/A',
        });
      } catch (error) {
        if (!cancelled) showToast(error.message || 'Could not open TCP monitor', 'error');
      }
    }

    openTcpMonitor();
    return () => {
      cancelled = true;
      if (openedSessionId) {
        setTcpSessionId(current => current === openedSessionId ? '' : current);
        fetch(apiUrl(`/tcp/session/${openedSessionId}`), { method: 'DELETE' }).catch(() => {});
      }
    };
  }, [view, udpBoardId, udpBoardIp, udpBoardPort, udpBoardStatus, board?.mac]);

  useEffect(() => {
    if (view !== 'tcp' || !tcpSessionId || tcpPaused) return undefined;

    const sessionId = tcpSessionId;
    let stopped = false;
    let timer;
    let controller;
    async function pollTcpPackets() {
      try {
        controller = new AbortController();
        const response = await fetch(
          apiUrl(`/tcp/packets/${sessionId}?after=${tcpLastSequenceRef.current}`),
          { signal: controller.signal },
        );
        const data = await response.json();
        if (response.status === 404) {
          stopped = true;
          setTcpSessionId(current => current === sessionId ? '' : current);
          return;
        }
        if (!response.ok) throw new Error(data.detail || 'TCP monitor stopped');
        if (!stopped) appendTcpPackets(data.packets, sessionId);
        if (!data.connected) {
          stopped = true;
          setTcpSessionId(current => current === sessionId ? '' : current);
          fetch(apiUrl(`/tcp/session/${sessionId}`), { method: 'DELETE' }).catch(() => {});
          showToast('TCP connection was closed by the board', 'error');
          return;
        }
      } catch (error) {
        if (!stopped && error.name !== 'AbortError') {
          showToast(error.message || 'TCP monitor connection failed', 'error');
        }
      }
      if (!stopped) timer = setTimeout(pollTcpPackets, 400);
    }

    pollTcpPackets();
    return () => {
      stopped = true;
      clearTimeout(timer);
      controller?.abort();
    };
  }, [view, tcpSessionId, tcpPaused]);

  useEffect(() => {
    if (view === 'uart' && !uartConnected) refreshUartPorts(false);
  }, [view, uartConnected]);

  useEffect(() => {
    if (view === 'uart' || !uartSessionId) return;
    const closingSession = uartSessionId;
    setUartSessionId('');
    setUartConnected(false);
    fetch(apiUrl(`/uart/session/${closingSession}`), { method: 'DELETE' }).catch(() => {});
  }, [view, uartSessionId]);

  useEffect(() => {
    if (view !== 'uart' || !uartSessionId || !uartConnected) return undefined;

    const sessionId = uartSessionId;
    let stopped = false;
    let timer;
    let controller;
    async function pollUartEvents() {
      try {
        controller = new AbortController();
        const response = await fetch(
          apiUrl(`/uart/events/${sessionId}?after=${uartLastSequenceRef.current}`),
          { signal: controller.signal },
        );
        const data = await response.json();
        if (response.status === 404) {
          stopped = true;
          setUartSessionId(current => current === sessionId ? '' : current);
          setUartConnected(false);
          return;
        }
        if (!response.ok) throw new Error(data.detail || 'UART monitor stopped');
        if (!stopped) appendUartEvents(data.events, sessionId);
        if (!data.connected) {
          stopped = true;
          setUartSessionId(current => current === sessionId ? '' : current);
          setUartConnected(false);
          fetch(apiUrl(`/uart/session/${sessionId}`), { method: 'DELETE' }).catch(() => {});
          return;
        }
      } catch (error) {
        if (!stopped && error.name !== 'AbortError') {
          showToast(error.message || 'UART monitor connection failed', 'error');
        }
      }
      if (!stopped) timer = setTimeout(pollUartEvents, 150);
    }

    pollUartEvents();
    return () => {
      stopped = true;
      clearTimeout(timer);
      controller?.abort();
    };
  }, [view, uartSessionId, uartConnected]);

  useEffect(() => {
    uartEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [uartLines, view]);

  const online = boards.filter(b => b.status === 'online').length;

  return (
    <div
      className="network-dashboard"
      style={{
        '--nd-blue-bg': theme.blueBg,
        '--nd-green-pulse-start': `${theme.green}66`,
        '--nd-green-pulse-end': `${theme.green}00`,
        '--nd-placeholder': theme.textMuted,
        '--nd-row-hover': isDark ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.02)',
        '--nd-sidebar-active': theme.sidebarActive,
        display: 'flex',
        minHeight: '100vh',
        fontFamily: FONT,
        background: theme.bg,
        color: theme.text,
        ...layoutTransition,
      }}
    >
      <DashboardSidebar
        theme={theme}
        isCollapsed={isCollapsed}
        view={view}
        boards={boards}
        monitoredIndex={monitored}
        onlineCount={online}
        pendingDhcpCount={dhcpLeases.filter(lease => lease.status === 'pending').length}
        onToggleCollapsed={() => setIsCollapsed(current => !current)}
        onSelectView={setView}
        onMonitorBoard={monitorBoard}
        onMonitorTcpBoard={monitorTcpBoard}
      />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100vh', overflowY: 'auto' }}>

        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 16, background: theme.panel,
          borderBottom: `1px solid ${theme.border}`, padding: '14px 32px', position: 'sticky', top: 0, zIndex: 40,
          boxShadow: '0 1px 2px rgba(0,0,0,0.02)', ...layoutTransition
        }}>
          <button
            onClick={() => setIsDark(!isDark)}
            style={{
              width: 38, height: 38, borderRadius: 10, background: isDark ? '#232329' : '#F1F2F8',
              border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: theme.textSecondary, cursor: 'pointer', ...layoutTransition
            }}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>

        <div style={{ padding: '32px', maxWidth: 1400, width: '100%', margin: '0 auto', boxSizing: 'border-box' }}>

          {view === 'fpga' && (
            <FpgaBoardsView
              theme={theme}
              isDark={isDark}
              infoOpen={infoOpen.fpga}
              onToggleInfo={() => toggleInfo('fpga')}
              boards={boards}
              boardFlashId={boardFlashId}
              boardConnectingId={boardConnectingId}
              onEdit={openEdit}
              onToggleConnection={toggleStatus}
              onMonitor={monitorBoard}
              onDelete={setDeleteIndex}
              catalog={{
                open: catalogOpen,
                vendors: catalogVendors,
                vendor: catalogVendor,
                boards: catalogBoards,
                boardFile: catalogBoardFile,
                loading: catalogLoading,
                error: catalogError,
                onToggle: openCatalog,
                onSelectVendor: loadCatalogBoards,
                onSelectBoard: setCatalogBoardFile,
                onUseBoard: useCatalogBoard,
              }}
              registration={{ form, onChange: setForm, onSubmit: addBoard }}
            />
          )}

          {view === 'udp' && board && (
            <UdpMonitorView
              theme={theme}
              isDark={isDark}
              infoOpen={infoOpen.udp}
              onToggleInfo={() => toggleInfo('udp')}
              board={board}
              monitor={{
                packets,
                paused,
                destinationPort: destPort,
                payload,
                filter,
                packetFlashId,
                selectedPacketId,
                sessionId: udpSessionId,
                localInfo: udpLocalInfo,
                boardMac: udpBoardMac,
                sending: udpSending,
              }}
              actions={{
                onClear: () => {
                  setPackets([]);
                  setSelectedPacketId(null);
                  showToast('Packet log cleared');
                },
                onTogglePause: () => setPaused(current => !current),
                onFilterChange: setFilter,
                onSelectPacket: setSelectedPacketId,
                onDestinationPortChange: setDestPort,
                onPayloadChange: setPayload,
                onSend: sendPacket,
              }}
            />
          )}

          {view === 'tcp' && board && (
            <UdpMonitorView
              theme={theme}
              isDark={isDark}
              protocol="TCP"
              infoOpen={infoOpen.tcp}
              onToggleInfo={() => toggleInfo('tcp')}
              board={board}
              monitor={{
                packets: tcpPackets,
                paused: tcpPaused,
                destinationPort: tcpDestPort,
                payload: tcpPayload,
                filter: tcpFilter,
                packetFlashId: tcpPacketFlashId,
                selectedPacketId: tcpSelectedPacketId,
                sessionId: tcpSessionId,
                localInfo: tcpLocalInfo,
                boardMac: tcpBoardMac,
                sending: tcpSending,
              }}
              actions={{
                onClear: () => {
                  setTcpPackets([]);
                  setTcpSelectedPacketId(null);
                  showToast('TCP log cleared');
                },
                onTogglePause: () => setTcpPaused(current => !current),
                onFilterChange: setTcpFilter,
                onSelectPacket: setTcpSelectedPacketId,
                onDestinationPortChange: setTcpDestPort,
                onPayloadChange: setTcpPayload,
                onSend: sendTcpData,
              }}
            />
          )}

          {view === 'icmp' && (
            <PingDiagnosticsView
              theme={theme}
              infoOpen={infoOpen.icmp}
              onToggleInfo={() => toggleInfo('icmp')}
              boards={boards}
              diagnostic={{
                boardChoice: icmpBoardChoice,
                target: icmpTarget,
                results: icmpResults,
                running: isPinging,
              }}
              actions={{
                onSelectBoard: pickIcmpBoard,
                onTargetChange: value => {
                  setIcmpTarget(value);
                  setIcmpBoardChoice('custom');
                },
                onRun: runIcmpDiagnostic,
              }}
            />
          )}

          {view === 'uart' && (
            <UartTerminalView
              theme={theme}
              infoOpen={infoOpen.uart}
              onToggleInfo={() => toggleInfo('uart')}
              terminal={{
                connected: uartConnected,
                ports: uartPorts,
                port: uartPort,
                baud: uartBaud,
                lineEnding: uartLineEnding,
                lines: uartLines,
                input: uartInput,
                connecting: uartConnecting,
              }}
              actions={{
                onPortChange: setUartPort,
                onRefreshPorts: refreshUartPorts,
                onBaudChange: setUartBaud,
                onLineEndingChange: setUartLineEnding,
                onToggleConnection: toggleUartConnection,
                onClear: clearUart,
                onInputChange: setUartInput,
                onSend: sendUartCommand,
              }}
              endRef={uartEndRef}
            />
          )}

          {view === 'dhcp' && (
            <DhcpDiscoveryView
              theme={theme}
              infoOpen={infoOpen.dhcp}
              onToggleInfo={() => toggleInfo('dhcp')}
              discovery={{
                discovering: dhcpDiscovering,
                listenerState: dhcpListenerState,
                leases: dhcpLeases,
                error: dhcpError,
                subnet: dhcpSubnet,
                interfaceName: dhcpInterface,
              }}
              onStart={startDhcpListener}
              onPause={() => changeDhcpListener('pause')}
              onResume={() => changeDhcpListener('resume')}
              onStop={() => changeDhcpListener('stop')}
              onApproveLease={approveDhcpLease}
            />
          )}

        </div>
      </div>

      {editingIndex !== null && (
        <EditBoardDialog
          theme={theme}
          form={editForm}
          onChange={setEditForm}
          onCancel={cancelEdit}
          onSave={saveEdit}
        />
      )}

      {discoveredBoardDraft !== null && (
        <AddDiscoveredBoardDialog
          theme={theme}
          form={discoveredBoardDraft}
          onChange={setDiscoveredBoardDraft}
          onCancel={() => setDiscoveredBoardDraft(null)}
          onAdd={confirmDiscoveredBoard}
        />
      )}

      {deleteIndex !== null && (
        <DeleteBoardDialog
          theme={theme}
          boardName={boards[deleteIndex]?.name}
          onCancel={cancelDelete}
          onConfirm={confirmDelete}
        />
      )}

      <ToastStack toasts={toasts} />
    </div>
  );
}
