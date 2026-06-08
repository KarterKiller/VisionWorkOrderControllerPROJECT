import { LightningElement, api } from 'lwc';
import analyzeAndCreateWorkOrder from '@salesforce/apex/VisionWorkOrderController.analyzeAndCreateWorkOrder';

const STATE = { IDLE: 'idle', SCANNING: 'scanning', RESULT: 'result', ERROR: 'error' };

export default class VisionWorkOrder extends LightningElement {
    @api recordId;

    _state = STATE.IDLE;
    imagePreview;
    result;
    labels = [];
    error;

    // --- State getters ---
    get isIdle()     { return this._state === STATE.IDLE; }
    get isScanning() { return this._state === STATE.SCANNING; }
    get hasResult()  { return this._state === STATE.RESULT; }
    get hasError()   { return this._state === STATE.ERROR; }

    get rootClass() {
        return `vwo-root vwo-root--${this._state}`;
    }

    // --- Trigger hidden input ---
    triggerInput() {
        this.refs.fileInput.click();
    }

    async handleImageCapture(event) {
        const file = event.target.files[0];
        if (!file) return;

        this.error = undefined;
        this.result = undefined;
        this.labels = [];

        // Show preview + scanning state
        this.imagePreview = await this.readAsDataURL(file);
        this._state = STATE.SCANNING;

        try {
            const base64 = this.imagePreview.split(',')[1];

            const res = await analyzeAndCreateWorkOrder({
                imageBase64: base64,
                accountId: this.recordId || '',
                fileName: file.name
            });

            this.result = res;
            this.labels = (res.labels || []).map((l, i) => ({
                ...l,
                scoreDisplay: Math.round(l.score * 100) + '%',
                barStyle: `width:${Math.round(l.score * 100)}%; animation-delay:${i * 0.08}s`
            }));
            this._state = STATE.RESULT;

        } catch (e) {
            this.error = e?.body?.message || e?.message || 'Erreur inconnue.';
            this._state = STATE.ERROR;
        }
    }

    handleReset() {
        this._state = STATE.IDLE;
        this.imagePreview = undefined;
        this.result = undefined;
        this.labels = [];
        this.error = undefined;
        // Reset file input
        if (this.refs.fileInput) {
            this.refs.fileInput.value = '';
        }
    }

    readAsDataURL(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(new Error('Lecture fichier échouée'));
            reader.readAsDataURL(file);
        });
    }
}