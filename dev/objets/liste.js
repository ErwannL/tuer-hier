import '../level/musee.js'; const s = window.shot; window.shot = async n => n === 'liste' ? window.liste() : s(n);
