function validCalendarDate(year, month, day) {
    if (month < 1 || month > 12 || day < 1) return false;
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    return day <= [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
}
function parseStrictISO(value) {
    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(\.\d{1,3})?(Z|([+-])(\d{2}):(\d{2}))$/);
    if (!match) return null;
    const [, year, month, day, hour, minute, second, , zone, , offsetHour, offsetMinute] = match;
    if (!validCalendarDate(Number(year), Number(month), Number(day)) || Number(hour) > 23 || Number(minute) > 59 || Number(second) > 59) return null;
    if (zone !== 'Z' && (Number(offsetHour) > 23 || Number(offsetMinute) > 59)) return null;
    const ms = Date.parse(value);
    return Number.isFinite(ms) ? new Date(ms) : null;
}
function clearOutputValues() {
    Object.values(outputs).forEach(element => { element.textContent = '-'; });
    Object.keys(values).forEach(key => { delete values[key]; });
    resultLabel.textContent = '대기 중';
}
function parseLocalDateInput(raw) {
    const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/);
    if (!match) return null;
    const [, year, month, day, hour, minute, second = '0'] = match;
    if (Number(year) < 1 || !validCalendarDate(Number(year), Number(month), Number(day)) || Number(hour) > 23 || Number(minute) > 59 || Number(second) > 59) return null;
    const date = new Date(raw);
    if (!Number.isFinite(date.getTime()) || date.getFullYear() !== Number(year) || date.getMonth() + 1 !== Number(month) || date.getDate() !== Number(day) || date.getHours() !== Number(hour) || date.getMinutes() !== Number(minute) || date.getSeconds() !== Number(second)) return null;
    return date;
}

        const timestampInput = document.getElementById('timestampInput');
        const dateInput = document.getElementById('dateInput');
        const statusEl = document.getElementById('status');
        const resultLabel = document.getElementById('resultLabel');
        const outputs = {
            seconds: document.getElementById('secondsOut'),
            milliseconds: document.getElementById('millisecondsOut'),
            local: document.getElementById('localOut'),
            kst: document.getElementById('kstOut'),
            utc: document.getElementById('utcOut')
        };
        const values = {};

        function pad(value) {
            return String(value).padStart(2, '0');
        }

        function toLocalInputValue(date) {
            return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
        }

        function formatInZone(date, timeZone) {
            return new Intl.DateTimeFormat('ko-KR', {
                timeZone,
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false,
                timeZoneName: 'short'
            }).format(date);
        }

        function setStatus(message, isError = false) {
            statusEl.textContent = message;
            statusEl.classList.toggle('is-error', isError);
        }

        function render(date, label) {
            const ms = date.getTime();
            if (!Number.isFinite(ms)) {
                clearOutputValues();
                setStatus('올바른 날짜 또는 timestamp를 입력해 주세요.', true);
                return;
            }
            values.seconds = Math.floor(ms / 1000).toString();
            values.milliseconds = ms.toString();
            values.local = formatInZone(date, Intl.DateTimeFormat().resolvedOptions().timeZone);
            values.kst = formatInZone(date, 'Asia/Seoul');
            values.utc = date.toISOString();

            outputs.seconds.textContent = values.seconds;
            outputs.milliseconds.textContent = values.milliseconds;
            outputs.local.textContent = values.local;
            outputs.kst.textContent = values.kst;
            outputs.utc.textContent = values.utc;
            resultLabel.textContent = label;
            setStatus('변환이 완료되었습니다.');
        }

        function parseTimestamp(raw) {
            const normalized = raw.trim().replace(/,/g, '');
            if (!normalized || !/^-?\d+(\.\d+)?$/.test(normalized)) return null;
            const number = Number(normalized);
            if (!Number.isFinite(number)) return null;
            const abs = Math.abs(number);
            const unit=document.getElementById('timestamp-unit').value;
            const milliseconds=unit==='seconds'?number*1000:unit==='milliseconds'?number:abs<100000000000?number*1000:number;
            return new Date(milliseconds);
        }

        function convertTimestamp() {
            const date = parseTimestamp(timestampInput.value);
            if (!date || !Number.isFinite(date.getTime())) {
                Object.values(outputs).forEach(el=>el.textContent='-');
                Object.keys(values).forEach(key=>delete values[key]);
                setStatus('숫자 timestamp를 입력해 주세요. 초와 밀리초를 모두 지원합니다.', true);
                return;
            }
            dateInput.value = toLocalInputValue(date);
            render(date, 'timestamp 입력 · '+document.getElementById('timestamp-unit').selectedOptions[0].textContent);
        }

        function convertDate() {
            clearOutputValues();
            const date = parseLocalDateInput(dateInput.value);
            if (!date) {
                setStatus('실제 달력의 날짜와 현재 시간대에 존재하는 시간을 선택해 주세요.', true);
                return;
            }
            document.getElementById('timestamp-unit').value = 'seconds';
            timestampInput.value = Math.floor(date.getTime() / 1000).toString();
            render(date, '날짜 입력 기준');
        }

        function fillNow() {
            document.getElementById('timestamp-unit').value = 'seconds';
            const now = new Date();
            timestampInput.value = Math.floor(now.getTime() / 1000).toString();
            dateInput.value = toLocalInputValue(now);
            render(now, '현재 시간 기준');
        }

        function clearAll() {
            timestampInput.value = '';
            dateInput.value = '';
            Object.values(outputs).forEach((el) => { el.textContent = '-'; });
            Object.keys(values).forEach((key) => { delete values[key]; });
            resultLabel.textContent = '대기 중';
            setStatus('timestamp를 입력하거나 날짜를 선택해 변환하세요.');
        }

        async function copyValue(key) {
            const value = values[key];
            if (!value) {
                setStatus('복사할 변환 결과가 없습니다.', true);
                return;
            }
            try { await navigator.clipboard.writeText(value); setStatus('복사되었습니다.'); } catch { setStatus('복사 권한이 없습니다. 표시된 결과를 직접 선택해 주세요.',true); }
        }

        function updateLiveClock() {
            const now = new Date();
            document.getElementById('liveTimestamp').textContent = Math.floor(now.getTime() / 1000).toString();
            document.getElementById('liveDate').textContent = formatInZone(now, 'Asia/Seoul');
        }

        function renderQuickList() {
            const items = [
                ['현재 시간', new Date()],
                ['오늘 00:00 KST', new Date(new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Seoul' }) + 'T00:00:00+09:00')],
                ['내일 00:00 KST', new Date(new Date(new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Seoul' }) + 'T00:00:00+09:00').getTime() + 86400000)],
                ['Unix epoch', new Date(0)]
            ];
            document.getElementById('quickList').innerHTML = items.map(([label, date]) => {
                const seconds = Math.floor(date.getTime() / 1000);
                return `<div class="quick-item"><span>${label}</span><strong>${seconds}</strong><button class="copy-mini" data-quick="${seconds}">복사</button></div>`;
            }).join('');
        }

        document.getElementById('timestampBtn').addEventListener('click', convertTimestamp);
        document.getElementById('dateBtn').addEventListener('click', convertDate);
        document.getElementById('nowBtn').addEventListener('click', fillNow);
        document.getElementById('clearBtn').addEventListener('click', clearAll);
        timestampInput.addEventListener('keydown', (event) => {
            if (event.key === 'Enter') convertTimestamp();
        });
        dateInput.addEventListener('change', convertDate);
        document.querySelectorAll('[data-copy]').forEach((button) => {
            button.addEventListener('click', () => copyValue(button.dataset.copy));
        });
        document.getElementById('quickList').addEventListener('click', async (event) => {
            const button = event.target.closest('[data-quick]');
            if (!button) return;
            await navigator.clipboard.writeText(button.dataset.quick);
            setStatus('기준 시간이 복사되었습니다.');
        });

        updateLiveClock();
        renderQuickList();
        fillNow();
        setInterval(updateLiveClock, 1000);

let batchText='';
document.getElementById('iso-convert').addEventListener('click', () => {
    clearOutputValues();
    const date = parseStrictISO(document.getElementById('iso-input').value.trim());
    if (!date) { setStatus('실제 날짜·00~23시와 시간대(Z 또는 ±HH:MM)가 있는 ISO 값을 입력하세요. 소수 초는 3자리까지 지원합니다.', true); return; }
    render(date, 'ISO 입력 기준');
});
document.getElementById('batch-convert').addEventListener('click',()=>{const lines=document.getElementById('batch-times').value.trim().split(/\r?\n/);batchText='';if(lines.length>100||lines.join('').length>10000||!lines[0]){document.getElementById('batch-result').textContent='1~100줄, 총 10,000자 이하로 입력하세요.';return;}batchText='input\tseconds\tmilliseconds\tUTC\n'+lines.map(line=>{const d=parseTimestamp(line);return d&&Number.isFinite(d.getTime())?[line.trim(),Math.floor(d.getTime()/1000),d.getTime(),d.toISOString()].join('\t'):'오류\t-\t-\t입력값 확인';}).join('\n');document.getElementById('batch-result').textContent=batchText;});
document.getElementById('batch-download').addEventListener('click',()=>{if(!batchText){setStatus('먼저 일괄 변환하세요.',true);return;}const url=URL.createObjectURL(new Blob([batchText],{type:'text/tab-separated-values;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='timestamps.tsv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
