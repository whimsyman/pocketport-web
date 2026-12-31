'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const owner = 'whimsyman/pocketport-web';
const releases = 'https://github.com/' + owner + '/releases';
const latest = 'https://api.github.com/repos/' + owner + '/releases/latest';
const packages = [
  { id:'win', icon:'windows', label:'Windows', detail:'x64 setup · EXE', file:'PocketPort-Setup.exe' },
  { id:'exe', icon:'windows', label:'Windows', detail:'x64 portable', file:'PocketPort.exe' },
  { id:'msi', icon:'windows', label:'Windows', detail:'x64 installer · MSI', file:'PocketPort-Setup.msi' },
  { id:'arm', icon:'mac', label:'macOS', detail:'Apple silicon', file:'PocketPort-mac-arm64.tar.gz' },
  { id:'intel', icon:'mac', label:'macOS', detail:'Intel', file:'PocketPort-mac-x64.tar.gz' },
  { id:'linux', icon:'linux', label:'Linux', detail:'x64', file:'PocketPort-linux-x64.tar.gz' },
  { id:'relay', icon:'iphone', label:'PocketRelay', detail:'iPhone · unsigned IPA', file:'PocketRelay.ipa' }
];

const instructions = {
  windows:[
    ['Install PocketPort', 'Run PocketPort-Setup.exe and choose Install. Open PocketPort from Start. Windows may show an unknown publisher. Only run a build you trust.'],
    ['Connect your iPhone', 'Install Apple Devices for USB support if needed. Unlock the phone, plug it in with a data cable and tap Trust if you recognize the computer.'],
    ['Sign and install', 'Open an IPA or try Create app → Build IPA. Choose Auto sign, review the sign-in details and select your team. Choose Sign this IPA, then Install on iPhone.']
  ],
  mac:[
    ['Find your chip', 'Choose Apple menu → About This Mac. Download the Apple silicon build for an Apple M-series chip or Intel for an Intel processor.'],
    ['Launch the companion', 'Extract the .tar.gz file. In Terminal, open the extracted folder and run ./PocketPort. A local dashboard opens in your browser. This build is not notarized.'],
    ['Connect and install', 'Plug in your unlocked iPhone, approve Trust and select your IPA in the local dashboard. Follow the signing and installation prompts.']
  ],
  linux:[
    ['Set up USB', 'Install usbmuxd, OpenSSL 3 and libimobiledevice from your distribution. Start the USB service, connect your iPhone and approve Trust.'],
    ['Launch PocketPort', 'Extract the .tar.gz file. Open a terminal in the extracted folder and run ./PocketPort. Keep the process running while you use the dashboard.'],
    ['Choose your app', 'Open the local dashboard on this computer, choose your IPA and follow the signing and installation prompts.']
  ],
  iphone:[
    ['Start on your computer', 'PocketRelay tracks expiration dates on your iPhone. Download the unsigned IPA on your computer along with PocketPort for your operating system.'],
    ['Install the companion', 'Connect your phone, open PocketRelay.ipa in PocketPort and sign it for this iPhone. Confirm the install. It uses one free app slot.'],
    ['Link your iPhone', 'Open PocketRelay once. On the desktop, choose Library → Link Relay to share approved app names and expiry dates. Keep the computer connected and signed in to process refresh requests.']
  ]
};

function guide(os) {
  for (const tab of $$('.tabs button')) tab.setAttribute('aria-pressed', String(tab.dataset.platform === os));
  $('#steps').replaceChildren(...instructions[os].map(([title, body]) => {
    const row = document.createElement('li');
    const heading = document.createElement('strong');
    const text = document.createElement('p');
    heading.textContent = title;
    text.textContent = body;
    if (os === 'windows' && title === 'Connect your iPhone') {
      const link = document.createElement('a');
      link.href = 'https://apps.microsoft.com/detail/9np83lwlpz9k';
      link.textContent = 'Get Apple Devices ↗';
      link.target = '_blank';
      link.rel = 'noopener';
      text.append(' ', link);
    }
    row.append(heading, text);
    return row;
  }));
}

function showDialog(id) {
  const open = $('dialog[open]');
  if (open) open.close();
  const next = document.getElementById(id);
  next.showModal();
  next.scrollTop = 0;
}

for (const button of $$('[data-dialog]')) {
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-controls', button.dataset.dialog);
  button.addEventListener('click', () => showDialog(button.dataset.dialog));
}
for (const button of $$('.tabs button')) {
  button.addEventListener('click', () => guide(button.dataset.platform));
}
for (const dialog of $$('dialog')) {
  dialog.addEventListener('click', event => {
    if (event.target === dialog || event.target.closest('.dismiss,.dismiss-action')) dialog.close();
  });
}

function platform() {
  const ua = navigator.userAgent;
  const os = navigator.userAgentData?.platform || navigator.platform || '';
  if (/iPhone|iPad|iPod/.test(ua) || (/Mac/.test(os) && navigator.maxTouchPoints > 1))
    return 'iphone';
  if (/Android|CrOS|Windows Phone/.test(ua) || /Android|Chrome OS/.test(os)) return 'other';
  if (/^Win/i.test(os) || /Windows NT/.test(ua)) return 'windows';
  if (/Mac/.test(os) || /Macintosh/.test(ua)) return 'mac';
  if (/Linux/.test(os) || /Linux/.test(ua)) return 'linux';
  return 'other';
}

async function recommend(os) {
  if (os === 'iphone') return 'relay';
  if (!['windows','mac','linux'].includes(os)) return '';
  let hints;
  try {
    hints = await navigator.userAgentData?.getHighEntropyValues(['architecture','bitness','wow64']);
  } catch { /* Browsers may withhold architecture. Let the visitor choose. */ }
  const arch = (hints?.architecture || '').toLowerCase();
  if (os === 'mac') {
    // "Intel Mac" in Safari's user agent can also mean Apple silicon.
    if (arch.startsWith('arm') || /arm64|aarch64/i.test(navigator.platform)) return 'arm';
    if (arch.startsWith('x86')) return 'intel';
    return '';
  }
  if ((arch && !/^(x86|amd64)/.test(arch)) || /aarch64|arm64|armv\d|riscv|ppc64/i.test(navigator.platform+' '+navigator.userAgent)) return '';
  if (!hints?.bitness && /i[3-6]86|Windows NT [\d.]+; x86\b/i.test(navigator.platform+' '+navigator.userAgent) && !/WOW64/i.test(navigator.userAgent)) return '';
  if (hints?.bitness === '32' && !hints?.wow64) return '';
  if (!hints?.bitness && !/x86_64|x64|amd64|Win64|WOW64/i.test(navigator.platform + navigator.userAgent)) return '';
  return os === 'windows' ? 'win' : 'linux';
}

function formatSize(bytes) {
  if (!Number.isSafeInteger(bytes) || bytes <= 0) return '';
  return bytes < 1048576 ? Math.ceil(bytes / 1024) + ' KB' : (bytes / 1048576).toFixed(1) + ' MB';
}

async function metadata(url) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 4500);
  try {
    const response = await fetch(url, {credentials:'omit', cache:'no-cache', signal:abort.signal});
    if (!response.ok) throw new Error('Release unavailable');
    const data = await response.json();
    if (!/^v?\d+\.\d+\.\d+(-[\w.-]+)?$/.test(data.tag_name) || !Array.isArray(data.assets))
      throw new Error('Invalid release');
    return data;
  } finally {
    clearTimeout(timer);
  }
}

function icon(id) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('icon');
  use.setAttribute('href', '#' + id);
  svg.append(use);
  return svg;
}

function renderDownloads(release, preferred) {
  $('#starter').hidden = !release?.assets.some(item => item?.name === 'PocketTap.ipa' && (!item.state || item.state === 'uploaded'));
  const available = packages.map(build => {
    const asset = release?.assets.find(asset => asset?.name === build.file && (!asset.state || asset.state === 'uploaded'));
    // Only allow known public artifacts. Never navigate to a URL supplied in metadata.
    return asset && {...build, size:formatSize(asset.size), url:releases + '/latest/download/' + build.file};
  }).filter(Boolean);
  const chosen = available.find(build => build.id === preferred) ||
    (preferred === 'win' ? available.find(build => build.id === 'msi') : undefined);
  const list = $('#builds');
  const info = $('#release-info');
  const note = $('#build-note');
  const primary = $('#main-download');
  list.replaceChildren();
  note.textContent = '';
  primary.href = '#downloads';
  primary.setAttribute('aria-haspopup','dialog');
  if (available.length === 0) {
    $('#download-label').textContent = 'Check downloads';
    $('#release').textContent = 'Windows · macOS · Linux';
    info.textContent = 'Couldn’t load the latest downloads. Check your connection or browse releases on GitHub.';
    const retry = document.createElement('button');
    retry.className = 'key primary';
    retry.textContent = 'Try again';
    retry.addEventListener('click', refresh);
    list.append(retry);
    return;
  }

  info.textContent = 'PocketPort ' + release.tag_name + ' · Choose a build for your device.';
  if (os === 'mac') note.textContent = 'Check Apple menu → About This Mac to find your processor.';
  else if (os === 'iphone') note.textContent = 'PocketRelay tracks expiry dates. Sign and install its IPA with PocketPort on your computer. It uses one app slot.';
  else if (!chosen && os !== 'other') note.textContent = 'Check your processor before downloading. Only the published builds below are available.';

  if (chosen) {
    $('#download-label').textContent = chosen.id === 'relay' ? 'Get PocketRelay' : 'Download for ' + chosen.label;
    $('#os-icon').setAttribute('href', '#' + chosen.icon);
    $('#release').textContent = [release.tag_name, chosen.detail, chosen.size].filter(Boolean).join(' · ');
    if (chosen.id !== 'relay') {
      primary.href = chosen.url;
      primary.removeAttribute('aria-haspopup');
    }
  } else {
    const chooseMac = os === 'mac' && available.some(build => build.icon === 'mac');
    $('#download-label').textContent = chooseMac ? 'Download for Mac' : 'Choose a download';
    $('#os-icon').setAttribute('href', chooseMac ? '#mac' : '#download');
    $('#release').textContent = chooseMac ? 'Select your Mac processor' : release.tag_name + ' · All available builds';
  }

  if (chosen) available.sort((a, b) => Number(b.id === chosen.id) - Number(a.id === chosen.id));
  for (const item of available) {
    const link = document.createElement('a');
    link.className = 'build';
    link.href = item.url;
    if (item === chosen) link.setAttribute('aria-current','true');
    const logo = icon(item.icon);
    logo.classList.add('platform');
    const label = document.createElement('span');
    const title = document.createElement('strong');
    const detail = document.createElement('small');
    title.textContent = item.label;
    detail.textContent = [item.detail,item.size].filter(Boolean).join(' · ');
    label.append(title,detail);
    link.append(logo,label,icon('download'));
    list.append(link);
  }
}

const os = platform();
guide(os === 'other' ? 'windows' : os);
$('#main-download').addEventListener('click', e => {
  if ($('#main-download').getAttribute('href') === '#downloads') {
    e.preventDefault();
    showDialog('downloads');
  }
});
async function refresh() {
  $('#main-download').href = '#downloads';
  $('#main-download').setAttribute('aria-haspopup','dialog');
  $('#release-info').textContent = 'Checking published builds…';
  $('#builds').replaceChildren();
  // Read the published site catalog first. It also works when the browser
  // blocks requests to api.github.com or the shared API quota has run out.
  const data = metadata('release.json?v=230b').catch(() => metadata(latest)).catch(() => null);
  const [release, preferred] = await Promise.all([data, recommend(os)]);
  renderDownloads(release, preferred);
}

// WebUSB only observes a device the user explicitly selects. No pairing data,
// serial numbers, interface claims, writes or network transfers are needed.
const usb = navigator.usb;
const supported = Boolean(window.isSecureContext && usb?.requestDevice);
const scan = $('#scan');
const forget = $('#forget');
let selected;
function status(title, message, tone) {
  $('#usb-state').textContent = title;
  $('#usb-message').textContent = message;
  $('.usb-info').dataset.tone = tone || '';
}
function usbIdle() {
  status('Connect your iPhone', 'Use a USB data cable, unlock the phone and choose it in the browser prompt.');
  scan.querySelector('span').textContent = 'Choose device';
  forget.hidden = true;
  selected = null;
}
if (!supported) {
  status('WebUSB unavailable', 'Try Chrome or Edge on a supported computer, or connect your iPhone directly through PocketPort.', 'attention');
  scan.hidden = true;
  $('#usb-links').hidden = false;
  $('#usb-context').textContent = 'You can skip this browser check. The desktop app has its own device detection.';
} else {
  usbIdle();
  usb.addEventListener('disconnect', event => {
    if (event.device === selected) {
      usbIdle();
      status('Device disconnected', 'Reconnect the cable and choose your iPhone again.', 'attention');
    }
  });
  scan.addEventListener('click', async () => {
    scan.disabled = true;
    let device;
    try {
      device = await usb.requestDevice({filters:[{vendorId:0x05ac}]});
      selected = device;
      forget.hidden = !device.forget;
      scan.querySelector('span').textContent = 'Check again';
      if (!/iPhone/i.test(device.productName || '')) {
        status('Apple device selected', 'The browser could not identify this device as an iPhone. Use the desktop companion for a full check.', 'attention');
        return;
      }
      status('Checking USB…', 'Testing whether the browser can open the selected iPhone.');
      await device.open();
      await device.close();
      if (selected === device) status('iPhone detected', 'The USB check passed. The browser has released the connection. Continue in PocketPort.', 'success');
    } catch (error) {
      if (!device && error.name === 'NotFoundError') {
        status('No device selected', 'You can try again or connect through the desktop app.');
      } else if (device && selected === device) {
        status('iPhone listed', 'The operating system or another app may be using the USB connection. Continue in PocketPort.', 'attention');
      } else if (!device) {
        status('USB access unavailable', 'Check browser permissions or use the desktop app to connect.', 'attention');
      }
    } finally {
      if (device?.opened) await device.close().catch(() => {});
      scan.disabled = false;
    }
  });
  forget.addEventListener('click', async () => {
    if (!selected?.forget) return;
    forget.disabled = true;
    try {
      await selected.forget();
      usbIdle();
      status('Permission cleared', 'Choose the device again to grant browser access later.');
    } catch {
      status('Permission still active', 'You can remove this site’s USB access in your browser settings.', 'attention');
    } finally {
      forget.disabled = false;
    }
  });
}

document.documentElement.classList.add('js');
refresh();
