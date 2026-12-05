const APP_CONFIG = window.APP_CONFIG || {
  businessName: "Rahul Prints",
  businessEmail: "owner@example.com",
  businessPhone: "+919345574203",
  razorpayKeyId: "",
  razorpayEnabled: false,
  upiId: "rahul190812@ybl",
  upiPayeeName: "Rahul Siva",
  upiMerchantCode: "",
  maxForwardablePdfMb: 18,
  pricing: { bw: 1, color: 10 },
  serviceCharge: { enabled: false, fixed: 0, minimumOrder: 0 },
  paymentTimeoutMinutes: 5,
};

const state = {
  pdfAnalysis: null,
  currentOrder: null,
  paymentMethod: "upi",
  paymentExpiresAt: null,
  timerIntervalId: null,
  timerExpired: false,
  invoiceBlob: null,
  invoiceFileName: "",
  lastSuccessResponse: null,
  forceBlackWhite: false,
  processedBwUpload: null,
  processedBwPromise: null,
  isAnalyzingPdf: false,
  isSubmittingPayment: false,
  analysisProgress: null,
  analysisRunId: 0,
  upiFallbackTimerId: null,
  externalPaymentAttempt: null,
  isLaunchingRazorpay: false,
  upiLaunchCooldownUntil: 0,
  upiOptionsPulseTimerId: null,
  preferredUpiAppKey: "",
  scrollAnimationFrameId: null,
  scrollTargetTimerId: null,
  previewPdf: null,
  previewPage: 1,
  previewScale: 1,
  previewRotation: 0,
  previewRenderTask: null,
  deferredInstallPrompt: null,
};

const elements = {};
const UPI_APP_CONFIG = {
  gpay: {
    label: "Google Pay",
    iosScheme: "gpay",
    iosPath: "upi/pay",
  },
  phonepe: {
    label: "PhonePe",
    iosScheme: "phonepe",
    iosPath: "upi/pay",
  },
  paytm: {
    label: "Paytm",
  },
  bhim: {
    label: "BHIM",
  },
  other: {
    label: "Other UPI App",
  },
};
const UPI_APP_FALLBACK_DELAY_MS = 1800;
const DEVICE_PAYMENT_PROFILES = {
  desktop: {
    key: "desktop",
    badge: "Desktop Flow",
    heroTitle: "Scan the QR with your phone",
    heroCopy:
      "Payments go straight to Rahul Prints. On desktop, the smoothest flow is to scan the QR from your phone or copy the UPI details manually.",
    deviceTitle: "Desktop browsers are QR-first for UPI",
    deviceSummary:
      "Desktop browsers cannot reliably open mobile UPI apps. Scan the QR with Google Pay, PhonePe, Paytm, BHIM, or any UPI app on your phone.",
    qrNote:
      "Desktop mode: scan this QR with any UPI app on your phone. If needed, copy the UPI ID manually.",
    primaryButtonLabel: "Copy Payment Link",
    mobileAppsLabel: "Prefer to continue on your phone?",
    launchHelp:
      "Use the QR code first. If you need a fallback, copy the payment link or the UPI ID and open it on your phone.",
    showQuickPayApps: false,
    qrAriaLabel: "Scan the QR code with your phone to pay via UPI",
    steps: [
      "Open any UPI app on your phone and scan this QR code from your desktop screen.",
      "Complete the payment in your phone with the exact amount already filled in.",
      "Return here and submit the exact transaction ID and your UPI ID to unlock the receipt.",
    ],
    defaultFeedback:
      "Desktop flow ready. Scan the QR with any UPI app on your phone. The amount is already filled in for this order.",
  },
  android: {
    key: "android",
    badge: "Android Flow",
    heroTitle: "Tap Pay Now or the QR card",
    heroCopy:
      "Payments go straight to Rahul Prints through your UPI app, and the exact amount is filled automatically from this order.",
    deviceTitle: "Android uses the native UPI chooser",
    deviceSummary:
      "Tap Pay Now or the QR card to let Android show your installed UPI apps with the exact amount ready. If your phone asks, choose Google Pay, PhonePe, Paytm, BHIM, or another UPI app.",
    qrNote:
      "Android: tap this QR card or Pay Now to open your installed UPI apps, or scan the QR from another phone if needed.",
    primaryButtonLabel: "Open UPI Apps",
    mobileAppsLabel: "Prefer a specific UPI app?",
    launchHelp:
      "If the chooser does not appear, try the quick-pay app buttons, scan the QR code, or copy the UPI ID manually.",
    showQuickPayApps: true,
    qrAriaLabel: "Open the Android UPI chooser or scan the QR code",
    steps: [
      "Tap Pay Now or the QR card to open the Android UPI chooser.",
      "Pick Google Pay, PhonePe, Paytm, BHIM, or another installed UPI app and complete payment.",
      "Return here and submit the exact transaction ID and your UPI ID to unlock the receipt.",
    ],
    defaultFeedback:
      "Android flow ready. Tap Pay Now to open your installed UPI apps with the exact amount filled in. If your phone asks, choose the app you want to use.",
  },
  ios: {
    key: "ios",
    badge: "iPhone Flow",
    heroTitle: "Choose your UPI app below",
    heroCopy:
      "Payments go straight to Rahul Prints. On iPhone, the most reliable handoff is to pick the exact UPI app you want to open.",
    deviceTitle: "iPhone works best with app-specific launches",
    deviceSummary:
      "Tap the UPI app button you want to use so Safari can hand the payment to that app with the amount ready. If app opening is blocked, use the QR or copy the UPI ID.",
    qrNote:
      "iPhone: use the app buttons below for the cleanest handoff. If nothing opens, scan the QR from another device or copy the UPI ID.",
    primaryButtonLabel: "Choose UPI App",
    mobileAppsLabel: "Tap your UPI app",
    launchHelp:
      "Use Google Pay, PhonePe, Paytm, BHIM, or another installed UPI app. If none opens, scan the QR code or copy the UPI ID manually.",
    showQuickPayApps: true,
    qrAriaLabel: "Choose a UPI app on iPhone or scan the QR code",
    steps: [
      "Tap the UPI app button you want to use below the QR code.",
      "Complete payment inside that UPI app with the pre-filled amount.",
      "Return here and submit the exact transaction ID and your UPI ID to unlock the receipt.",
    ],
    defaultFeedback:
      "iPhone flow ready. Tap the UPI app you want to use below. If nothing opens, scan the QR from another device or copy the UPI ID.",
  },
};

document.addEventListener("DOMContentLoaded", () => {
  wireElements();
  applyPublicConfig();
  void refreshPublicConfig();
  bindEvents();
  initialiseExperience();
  registerProgressiveWebApp();
  refreshPricingPreview();
});

function wireElements() {
  [
    "fileInput",
    "fileName",
    "bwModeToggle",
    "bwModeHint",
    "bwModeStatus",
    "bwSavingsBanner",
    "bwSavingsTitle",
    "bwSavingsText",
    "costDisplay",
    "analysisBadgeText",
    "bwCount",
    "colorCount",
    "totalPages",
    "copiesPreview",
    "costPerCopy",
    "totalPrice",
    "bwPricingLine",
    "colorPricingLine",
    "printSubtotalLine",
    "serviceChargePricingLine",
    "minimumOrderPricingLine",
    "grandTotalLine",
    "uploadForm",
    "copies",
    "copiesDecreaseButton",
    "copiesIncreaseButton",
    "paperSize",
    "name",
    "phone",
    "email",
    "notes",
    "paymentSection",
    "paymentDetails",
    "paymentAmount",
    "orderIdDisplay",
    "paymentTimer",
    "timerChip",
    "razorpayLaunchButton",
    "razorpayAssistText",
    "qrTitleText",
    "upiPanelCopyText",
    "paymentDeviceBadge",
    "paymentDeviceTitle",
    "paymentDeviceSummary",
    "qrLauncherButton",
    "qrCode",
    "upiIdText",
    "upiPayeeNameText",
    "qrLauncherNoteText",
    "gpayLaunchButton",
    "phonePeLaunchButton",
    "paytmLaunchButton",
    "bhimLaunchButton",
    "otherUpiLaunchButton",
    "upiLaunchButton",
    "upiLaunchButtonIcon",
    "upiLaunchButtonLabel",
    "mobileUpiLabel",
    "copyUpiButton",
    "upiLaunchHelpText",
    "paymentAttemptActions",
    "paymentSucceededButton",
    "paymentFailedButton",
    "paymentPendingButton",
    "paymentConfirmationForm",
    "paymentFeedback",
    "paymentApp",
    "transactionId",
    "payerUpiId",
    "confirmPaymentButton",
    "confirmCodButton",
    "upiPanel",
    "codPanel",
    "paymentSuccess",
    "successTitle",
    "successLead",
    "deliveryStatus",
    "downloadInvoiceButton",
    "newOrderButton",
    "toast",
    "priceBwDisplay",
    "priceColorDisplay",
    "paymentWindowDisplay",
    "supportPhoneLink",
    "contactPhoneText",
    "contactEmailText",
    "paymentFlowStepOne",
    "paymentFlowStepTwo",
    "paymentFlowStepThree",
    "heroDropZone",
    "heroBrowseButton",
    "heroFileLimit",
    "uploadDropZone",
    "uploadFileLimit",
    "uploadProgress",
    "uploadProgressBar",
    "uploadProgressText",
    "selectedFileCard",
    "selectedFileName",
    "selectedFileMeta",
    "removeFileButton",
    "pdfPreviewPanel",
    "pdfPreviewCanvas",
    "previewSkeleton",
    "previewDocumentName",
    "previewZoomOut",
    "previewZoomIn",
    "previewZoomLabel",
    "previewRotate",
    "previewFullscreen",
    "previewPrevious",
    "previewNext",
    "previewPageNumber",
    "previewPageCount",
    "pageRange",
    "binding",
    "staple",
    "themeToggle",
    "searchButton",
    "searchDialog",
    "globalSearchInput",
    "searchResults",
    "mobileMenuButton",
    "topNav",
    "pwaInstallButton",
  ].forEach((id) => {
    elements[id] = document.getElementById(id);
  });

  elements.methodTabs = Array.from(document.querySelectorAll(".method-tab"));
  elements.paymentProgressItems = Array.from(document.querySelectorAll("[data-payment-step]"));
  elements.quickScrollLinks = Array.from(document.querySelectorAll("[data-scroll-target]"));
  elements.mobileNavLinks = Array.from(document.querySelectorAll(".mobile-bottom-nav a[href^='#']"));
  elements.mobileUpiApps = document.querySelector(".mobile-upi-apps");
  elements.journeySteps = Array.from(document.querySelectorAll("[data-journey-step]"));
}

function applyPublicConfig() {
  updateDeskEstimate();
  document.getElementById("deskBw").textContent = formatCurrency(APP_CONFIG.pricing.bw);
  document.getElementById("deskColor").textContent = formatCurrency(APP_CONFIG.pricing.color);
  elements.priceBwDisplay.textContent = formatCurrency(APP_CONFIG.pricing.bw);
  elements.priceColorDisplay.textContent = formatCurrency(APP_CONFIG.pricing.color);
  elements.paymentWindowDisplay.textContent = `${APP_CONFIG.paymentTimeoutMinutes} minutes`;
  elements.upiIdText.textContent = APP_CONFIG.upiId;
  if (elements.upiPayeeNameText) {
    elements.upiPayeeNameText.textContent = APP_CONFIG.upiPayeeName || APP_CONFIG.businessName;
  }
  if (elements.razorpayAssistText) {
    elements.razorpayAssistText.textContent = APP_CONFIG.razorpayEnabled
      ? "The receipt is generated only after Razorpay returns a verified successful payment."
      : "Razorpay is not configured yet. Add Razorpay keys on the server before accepting online payments.";
  }
  elements.supportPhoneLink.href = `tel:${normalisePhone(APP_CONFIG.businessPhone)}`;
  elements.supportPhoneLink.textContent = `Call ${APP_CONFIG.businessPhone}`;
  elements.contactPhoneText.textContent = APP_CONFIG.businessPhone;
  elements.contactEmailText.textContent = APP_CONFIG.businessEmail;
  const fileLimitLabel = `${getMaxForwardablePdfMb()} MB`;
  if (elements.heroFileLimit) elements.heroFileLimit.textContent = fileLimitLabel;
  if (elements.uploadFileLimit) elements.uploadFileLimit.textContent = fileLimitLabel;
  updateDeviceAwarePaymentUi();
}

async function refreshPublicConfig() {
  try {
    const response = await fetch("/api/settings/public", { cache: "no-store" });
    const result = await readJsonResponse(response);
    if (!response.ok || !result.success || !result.config) {
      return;
    }

    mergePublicConfig(result.config);
    applyPublicConfig();
    refreshPricingPreview();
  } catch {
    // The server-rendered config is enough when the refresh endpoint is unavailable.
  }
}

function mergePublicConfig(nextConfig = {}) {
  if (nextConfig.pricing) {
    APP_CONFIG.pricing = {
      ...APP_CONFIG.pricing,
      ...nextConfig.pricing,
    };
  }
  if (nextConfig.serviceCharge) {
    APP_CONFIG.serviceCharge = {
      ...getServiceChargeConfig(),
      ...nextConfig.serviceCharge,
    };
  }

  Object.keys(nextConfig).forEach((key) => {
    if (!["pricing", "serviceCharge"].includes(key)) {
      APP_CONFIG[key] = nextConfig[key];
    }
  });
}

function handlePublicConfigUpdated(event) {
  mergePublicConfig(event.detail?.config || event.detail || {});
  applyPublicConfig();
  refreshPricingPreview();
  syncCurrentOrderPricingAfterConfigUpdate();
}

function syncCurrentOrderPricingAfterConfigUpdate() {
  if (!state.currentOrder || !state.pdfAnalysis || !elements.fileInput?.files?.[0]) {
    return;
  }

  try {
    state.currentOrder = buildOrderFromForm({
      orderId: state.currentOrder.orderId,
      createdAt: state.currentOrder.createdAt,
    });
    if (isPendingPaymentSessionVisible()) {
      renderPaymentSession({
        restartTimer: true,
        resetConfirmationFields: true,
        keepScroll: true,
      });
      showToast("Pricing was updated. Review the refreshed total before paying.");
    }
  } catch {
    // If the form is incomplete, the next review action will rebuild the order.
  }
}

async function loadPdfTools() {
  if (!window.pdfjsLib) {
    const pdf = await import("/vendor/pdf.mjs");
    pdf.GlobalWorkerOptions.workerSrc = "/vendor/pdf.worker.mjs";
    window.pdfjsLib = pdf;
  }
}

const scriptLoads = new Map();
function loadCheckoutScript(url) {
  if (!scriptLoads.has(url)) {
    const ready = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = url;
      script.onload = resolve;
      script.onerror = () => {
        scriptLoads.delete(url);
        reject(new Error("Could not load the required tool. Check your connection and try again."));
      };
      document.head.append(script);
    });
    scriptLoads.set(url, ready);
  }
  return scriptLoads.get(url);
}

function isRazorpayReady() {
  return Boolean(APP_CONFIG.razorpayEnabled && APP_CONFIG.razorpayKeyId);
}

function refreshRazorpayButton() {
  if (!elements.razorpayLaunchButton) {
    return;
  }

  const disabled =
    !state.currentOrder ||
    state.timerExpired ||
    state.isLaunchingRazorpay ||
    state.isSubmittingPayment ||
    !isRazorpayReady();

  elements.razorpayLaunchButton.disabled = disabled;
  elements.razorpayLaunchButton.classList.toggle("is-loading", state.isLaunchingRazorpay || state.isSubmittingPayment);
  elements.razorpayLaunchButton.innerHTML =
    state.isLaunchingRazorpay
      ? '<span class="btn-spinner" aria-hidden="true"></span> Preparing Secure Checkout'
      : state.isSubmittingPayment
        ? '<span class="btn-spinner" aria-hidden="true"></span> Verifying Payment'
        : '<i class="fas fa-credit-card"></i> Pay Securely with Razorpay';
}

function prepareRazorpayCheckoutState() {
  if (!state.currentOrder) {
    return;
  }

  state.currentOrder.payment = {
    ...state.currentOrder.payment,
    method: "razorpay",
    app: "Razorpay Checkout",
    transactionId: "",
    payerUpiId: "",
    paidAt: "",
    razorpayOrderId: "",
    razorpayPaymentId: "",
    razorpaySignature: "",
    verificationStatus: "checkout-pending",
  };

  if (elements.razorpayAssistText) {
    elements.razorpayAssistText.textContent = isRazorpayReady()
      ? "Tap the button above to open Razorpay Checkout. The receipt is generated automatically after payment verification."
      : "Razorpay is not configured yet. Add Razorpay keys on the server before accepting online payments.";
  }

  refreshRazorpayButton();
}

function hasBlackWhiteConversionTools() {
  return APP_CONFIG.bwModeAvailable !== false;
}

function bindEvents() {
  document.addEventListener("visibilitychange", handlePaymentAppVisibilityChange);
  window.addEventListener("rahulprints:config-updated", handlePublicConfigUpdated);
  elements.fileInput.addEventListener("change", handleFileSelection);
  elements.bwModeToggle.addEventListener("change", handleBlackWhiteModeChange);
  elements.copies.addEventListener("input", handleCopiesChange);
  elements.copies.addEventListener("change", handleCopiesChange);
  elements.copiesDecreaseButton.addEventListener("click", () => adjustCopies(-1));
  elements.copiesIncreaseButton.addEventListener("click", () => adjustCopies(1));
  elements.uploadForm.addEventListener("submit", handleOrderReview);
  if (elements.razorpayLaunchButton) {
    elements.razorpayLaunchButton.addEventListener("click", launchRazorpayCheckout);
  }
  elements.paymentConfirmationForm.addEventListener("submit", confirmUpiPayment);
  elements.paymentApp.addEventListener("change", showDefaultPaymentFeedback);
  elements.transactionId.addEventListener("input", handleTransactionIdInput);
  elements.payerUpiId.addEventListener("input", handlePayerUpiIdInput);
  elements.gpayLaunchButton.addEventListener("click", () => launchNamedUpiApp("gpay"));
  elements.phonePeLaunchButton.addEventListener("click", () => launchNamedUpiApp("phonepe"));
  elements.paytmLaunchButton.addEventListener("click", () => launchNamedUpiApp("paytm"));
  elements.bhimLaunchButton.addEventListener("click", () => launchNamedUpiApp("bhim"));
  elements.otherUpiLaunchButton.addEventListener("click", () => launchNamedUpiApp("other"));
  elements.qrLauncherButton.addEventListener("click", handleQuickPayLauncher);
  elements.qrLauncherButton.addEventListener("keydown", handleQuickPayLauncherKeydown);
  elements.upiLaunchButton.addEventListener("click", launchUpiApp);
  elements.copyUpiButton.addEventListener("click", copyUpiId);
  elements.paymentSucceededButton.addEventListener("click", () => handleManualPaymentOutcome("success-selected"));
  elements.paymentFailedButton.addEventListener("click", () => handleManualPaymentOutcome("failed-selected"));
  elements.paymentPendingButton.addEventListener("click", () => handleManualPaymentOutcome("pending-selected"));
  if (elements.confirmCodButton) {
    elements.confirmCodButton.addEventListener("click", confirmCodOrder);
  }
  elements.downloadInvoiceButton.addEventListener("click", downloadInvoice);
  elements.newOrderButton.addEventListener("click", startFreshOrder);
  elements.quickScrollLinks.forEach((link) => link.addEventListener("click", handleQuickScrollLink));
  elements.methodTabs.forEach((button) =>
    button.addEventListener("click", () => setPaymentMethod(button.dataset.method))
  );
  bindExperienceEvents();
}

function initialiseExperience() {
  initialiseTheme();
  renderSearchResults("");
  updateJourneyStep("upload");
  updateUploadExperience();
  updateMobileNavActive();
  if (window.lucide) window.lucide.createIcons();
}

function registerProgressiveWebApp() {
  if ("serviceWorker" in navigator) {
    window.addEventListener(
      "load",
      () => {
        navigator.serviceWorker.register("/sw.js").catch(() => {
          // The website remains fully usable if an older browser cannot register the offline shell.
        });
      },
      { once: true }
    );
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    state.deferredInstallPrompt = event;
    setPwaInstallButton("Install app");
  });

  window.addEventListener("appinstalled", () => {
    state.deferredInstallPrompt = null;
    if (elements.pwaInstallButton) elements.pwaInstallButton.hidden = true;
    showToast("Rahul Prints is installed and ready from your home screen.");
  });

  if (isIosBrowser() && !isStandaloneApp()) {
    setPwaInstallButton("Add to Home Screen");
  }
}

function setPwaInstallButton(label) {
  if (!elements.pwaInstallButton || isStandaloneApp()) return;
  elements.pwaInstallButton.textContent = label;
  elements.pwaInstallButton.hidden = false;
}

async function promptPwaInstall() {
  if (state.deferredInstallPrompt) {
    const installPrompt = state.deferredInstallPrompt;
    state.deferredInstallPrompt = null;
    installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice?.outcome !== "accepted") {
      setPwaInstallButton("Install app");
    }
    return;
  }

  if (isIosBrowser()) {
    showToast("In Safari, tap Share, then choose Add to Home Screen.");
  }
}

function isIosBrowser() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function isStandaloneApp() {
  return window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
}

function bindExperienceEvents() {
  document.getElementById("estimate").addEventListener("input", updateDeskEstimate);
  elements.heroBrowseButton?.addEventListener("click", () => elements.fileInput.click());
  elements.fileInput.addEventListener("change", () => {
    if (elements.fileInput.files.length) scrollToElementWithHeaderOffset(elements.uploadForm);
  });
  elements.heroDropZone?.addEventListener("click", (event) => {
    if (!event.target.closest("button")) elements.fileInput.click();
  });
  elements.heroDropZone?.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      elements.fileInput.click();
    }
  });

  [elements.heroDropZone, elements.uploadDropZone].filter(Boolean).forEach((dropZone) => {
    ["dragenter", "dragover"].forEach((type) => dropZone.addEventListener(type, (event) => {
      event.preventDefault();
      dropZone.classList.add("is-dragging");
    }));
    ["dragleave", "drop"].forEach((type) => dropZone.addEventListener(type, (event) => {
      event.preventDefault();
      dropZone.classList.remove("is-dragging");
    }));
    dropZone.addEventListener("drop", handleFileDrop);
  });

  elements.removeFileButton?.addEventListener("click", clearSelectedFile);
  elements.previewZoomIn?.addEventListener("click", () => changePreviewScale(0.15));
  elements.previewZoomOut?.addEventListener("click", () => changePreviewScale(-0.15));
  elements.previewRotate?.addEventListener("click", () => {
    state.previewRotation = (state.previewRotation + 90) % 360;
    renderPreviewPage();
  });
  elements.previewPrevious?.addEventListener("click", () => changePreviewPage(-1));
  elements.previewNext?.addEventListener("click", () => changePreviewPage(1));
  elements.previewPageNumber?.addEventListener("change", () => {
    const page = Number(elements.previewPageNumber.value || 1);
    state.previewPage = Math.max(1, Math.min(state.previewPdf?.numPages || 1, page));
    renderPreviewPage();
  });
  elements.previewFullscreen?.addEventListener("click", () => {
    if (!document.fullscreenElement) elements.pdfPreviewPanel?.requestFullscreen?.();
    else document.exitFullscreen?.();
  });

  elements.themeToggle?.addEventListener("click", toggleTheme);
  elements.searchButton?.addEventListener("click", openSearch);
  elements.globalSearchInput?.addEventListener("input", (event) => renderSearchResults(event.target.value));
  elements.searchResults?.addEventListener("click", handleSearchSelection);
  elements.mobileMenuButton?.addEventListener("click", toggleMobileMenu);
  elements.pwaInstallButton?.addEventListener("click", promptPwaInstall);
  elements.topNav?.addEventListener("click", () => closeMobileMenu());
  document.addEventListener("click", handleOutsideMobileMenuClick);
  document.addEventListener("keydown", handleGlobalShortcut);
  window.addEventListener("resize", closeMobileMenu);
  window.addEventListener("scroll", handleExperienceScroll, { passive: true });
}

function handleFileDrop(event) {
  const file = Array.from(event.dataTransfer?.files || []).find(isPdfFile);
  if (!file) {
    showToast("Please drop a PDF file.", true);
    return;
  }
  const transfer = new DataTransfer();
  transfer.items.add(file);
  elements.fileInput.files = transfer.files;
  elements.fileInput.dispatchEvent(new Event("change", { bubbles: true }));
  scrollToElementWithHeaderOffset(elements.uploadForm, { duration: 360 });
}

function clearSelectedFile() {
  elements.fileInput.value = "";
  elements.fileInput.dispatchEvent(new Event("change", { bubbles: true }));
  showToast("PDF removed from this order.");
}

function updateUploadExperience(file = elements.fileInput?.files?.[0], progress = null, status = "idle") {
  if (!elements.selectedFileCard) return;
  const hasFile = Boolean(file);
  const isWorking = status === "working";
  const isReady = status === "ready";
  elements.uploadProgress.classList.toggle("is-hidden", !isWorking);
  elements.selectedFileCard.classList.toggle("is-hidden", !hasFile || isWorking);
  elements.pdfPreviewPanel.classList.toggle("is-hidden", !hasFile);
  elements.uploadDropZone?.classList.toggle("has-file", hasFile);
  elements.heroDropZone?.classList.toggle("has-file", hasFile);

  if (!hasFile) {
    elements.uploadProgressBar.style.width = "0%";
    return;
  }

  const total = Number(progress?.totalPages || 0);
  const processed = Number(progress?.processedPages || 0);
  const percentage = total ? Math.round((processed / total) * 100) : isReady ? 100 : 0;
  elements.uploadProgressBar.style.width = `${percentage}%`;
  elements.uploadProgressText.textContent = total ? `Analysing page ${processed} of ${total} - ${percentage}%` : "Opening and checking your PDF...";
  elements.selectedFileName.textContent = file.name;
  elements.selectedFileMeta.textContent = `${formatFileSize(file.size)}${state.pdfAnalysis ? ` - ${state.pdfAnalysis.totalPages} pages` : " - PDF"}`;
  elements.selectedFileCard.classList.toggle("is-ready", isReady);
}

function formatFileSize(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function loadPdfPreview(file) {
  if (!file || !elements.pdfPreviewCanvas) return;
  try {
    await loadPdfTools();
    elements.previewSkeleton.classList.remove("is-hidden");
    const data = await file.arrayBuffer();
    const pdf = await window.pdfjsLib.getDocument({ isEvalSupported: false, data }).promise;
    if (file !== elements.fileInput.files[0]) {
      await pdf.destroy();
      return;
    }
    state.previewPdf = pdf;
    state.previewPage = 1;
    state.previewScale = 1;
    state.previewRotation = 0;
    elements.previewDocumentName.textContent = file.name;
    elements.previewPageCount.textContent = String(state.previewPdf.numPages);
    elements.previewPageNumber.max = String(state.previewPdf.numPages);
    await renderPreviewPage();
  } catch (error) {
    elements.previewSkeleton?.classList.add("is-hidden");
  }
}

async function renderPreviewPage() {
  if (!state.previewPdf || !elements.pdfPreviewCanvas) return;
  state.previewRenderTask?.cancel?.();
  const page = await state.previewPdf.getPage(state.previewPage);
  const viewport = page.getViewport({ scale: state.previewScale, rotation: state.previewRotation });
  const canvas = elements.pdfPreviewCanvas;
  const context = canvas.getContext("2d");
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  elements.previewPageNumber.value = String(state.previewPage);
  elements.previewZoomLabel.textContent = `${Math.round(state.previewScale * 100)}%`;
  elements.previewPrevious.disabled = state.previewPage <= 1;
  elements.previewNext.disabled = state.previewPage >= state.previewPdf.numPages;
  state.previewRenderTask = page.render({ canvasContext: context, viewport });
  try {
    await state.previewRenderTask.promise;
    elements.previewSkeleton.classList.add("is-hidden");
  } catch (error) {
    if (error?.name !== "RenderingCancelledException") throw error;
  }
}

function changePreviewScale(delta) {
  state.previewScale = Math.max(0.55, Math.min(2, state.previewScale + delta));
  renderPreviewPage();
}

function changePreviewPage(delta) {
  state.previewPage = Math.max(1, Math.min(state.previewPdf?.numPages || 1, state.previewPage + delta));
  renderPreviewPage();
}

function initialiseTheme() {
  const saved = localStorage.getItem("rahulprints-theme");
  const preferred = window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  applyTheme(saved || preferred);
}

function toggleTheme() {
  applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem("rahulprints-theme", theme);
  const dark = theme === "dark";
  elements.themeToggle?.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
  if (elements.themeToggle) elements.themeToggle.innerHTML = `<i data-lucide="${dark ? "sun" : "moon"}"></i>`;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#242320" : "#fffbe9");
  if (window.lucide) window.lucide.createIcons();
}

const SEARCH_ITEMS = [
  { label: "Track an order", detail: "Check status or order history", target: "tracking", icon: "map-pin" },
  { label: "Print questions", detail: "File types, pricing and pickup", target: "faq", icon: "circle-help" },
  { label: "Upload a PDF", detail: "Start a new print order", target: "uploadForm", icon: "upload-cloud" },
  { label: "Black and white printing", detail: "Choose the affordable print mode", target: "uploadForm", icon: "palette" },
  { label: "Copies and paper size", detail: "Update print settings", target: "uploadForm", icon: "settings-2" },
  { label: "How it works", detail: "See the four-step process", target: "how-it-works", icon: "route" },
  { label: "Pricing", detail: "See B/W and color rates", target: "order", icon: "badge-indian-rupee" },
  { label: "Contact Rahul Prints", detail: "Get help with an order", target: "contact", icon: "headphones" },
];

function openSearch() {
  elements.searchDialog?.showModal();
  elements.globalSearchInput.value = "";
  renderSearchResults("");
  window.setTimeout(() => elements.globalSearchInput?.focus(), 40);
}

function renderSearchResults(query) {
  if (!elements.searchResults) return;
  const normalised = String(query || "").trim().toLowerCase();
  const matches = SEARCH_ITEMS.filter((item) => `${item.label} ${item.detail}`.toLowerCase().includes(normalised));
  elements.searchResults.innerHTML = matches.length ? matches.map((item) => `
    <button type="button" data-search-target="${item.target}"><i data-lucide="${item.icon}"></i><span><strong>${item.label}</strong><small>${item.detail}</small></span><i data-lucide="arrow-up-right"></i></button>
  `).join("") : '<div class="search-empty">No matching pages or settings.</div>';
  if (window.lucide) window.lucide.createIcons();
}

function handleSearchSelection(event) {
  const button = event.target.closest("[data-search-target]");
  if (!button) return;
  elements.searchDialog.close();
  const target = document.getElementById(button.dataset.searchTarget);
  if (target) scrollToElementWithHeaderOffset(target, { duration: 360 });
}

function handleGlobalShortcut(event) {
  if (event.key === "Escape") {
    closeMobileMenu();
  }

  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    openSearch();
  }
}

function toggleMobileMenu() {
  const open = !elements.topNav.classList.contains("is-open");
  elements.topNav.classList.toggle("is-open", open);
  elements.mobileMenuButton.setAttribute("aria-expanded", String(open));
}

function closeMobileMenu() {
  elements.topNav?.classList.remove("is-open");
  elements.mobileMenuButton?.setAttribute("aria-expanded", "false");
}

function handleOutsideMobileMenuClick(event) {
  if (!elements.topNav?.classList.contains("is-open")) {
    return;
  }

  if (event.target.closest("#topNav") || event.target.closest("#mobileMenuButton")) {
    return;
  }

  closeMobileMenu();
}

function handleExperienceScroll() {
  document.querySelector(".site-header")?.classList.toggle("is-scrolled", window.scrollY > 20);
  updateMobileNavActive();
}

function updateMobileNavActive() {
  if (!elements.mobileNavLinks?.length) {
    return;
  }

  const offset = getStickyHeaderOffset() + 96;
  let activeId = "home";

  elements.mobileNavLinks.forEach((link) => {
    const targetId = link.hash?.slice(1);
    const target = targetId ? document.getElementById(targetId) : null;

    if (target && target.getBoundingClientRect().top <= offset) {
      activeId = targetId;
    }
  });

  elements.mobileNavLinks.forEach((link) => {
    link.classList.toggle("is-active", link.hash === `#${activeId}`);
  });
}

function updateJourneyStep(step) {
  const order = ["upload", "settings", "review", "payment", "done"];
  const activeIndex = Math.max(0, order.indexOf(step));
  elements.journeySteps?.forEach((item, index) => {
    item.classList.toggle("is-current", index === activeIndex);
    item.classList.toggle("is-complete", index < activeIndex);
  });
}

async function handleFileSelection(event) {
  const file = event.target.files[0];
  const analysisRunId = state.analysisRunId + 1;
  state.analysisRunId = analysisRunId;

  clearPaymentFeedback();
  clearCompletedOrderArtifacts();
  clearProcessedBwCache();
  state.pdfAnalysis = null;
  state.isAnalyzingPdf = false;
  state.analysisProgress = null;
  refreshPricingPreview();
  resetPendingPaymentSession();

  if (!file) {
    elements.fileName.textContent = "No PDF selected yet.";
    state.previewPdf = null;
    updateUploadExperience();
    updateJourneyStep("upload");
    updateBlackWhiteModeUi();
    return;
  }

  if (!isPdfFile(file)) {
    event.target.value = "";
    elements.fileName.textContent = "Only PDF files are supported for automatic pricing.";
    updateUploadExperience();
    updateBlackWhiteModeUi();
    showToast("Please upload a PDF file. Page detection and pricing rely on PDF analysis.", true);
    return;
  }

  if (file.size > getMaxForwardablePdfBytes()) {
    event.target.value = "";
    elements.fileName.textContent = `PDF must stay within ${getMaxForwardablePdfMb()} MB for automatic owner email forwarding.`;
    updateUploadExperience();
    updateBlackWhiteModeUi();
    showToast(
      `This PDF is too large to email after payment. Please upload a PDF below ${getMaxForwardablePdfMb()} MB.`,
      true
    );
    return;
  }

  document.dispatchEvent(new Event("printu:working"));
  state.isAnalyzingPdf = true;
  state.analysisProgress = {
    fileName: file.name,
    processedPages: 0,
    totalPages: 0,
    bwPages: 0,
    colorPages: 0,
  };
  elements.fileName.textContent = `Opening ${file.name}...`;
  updateUploadExperience(file, state.analysisProgress, "working");
  updateJourneyStep("upload");
  loadPdfPreview(file);
  refreshPricingPreview();

  try {
    state.pdfAnalysis = await analyzePdf(file, (progress) => {
      if (state.analysisRunId !== analysisRunId) {
        return;
      }

      state.analysisProgress = {
        fileName: file.name,
        ...progress,
      };

      elements.fileName.textContent = progress.totalPages
        ? `Analyzing ${file.name} (${progress.processedPages}/${progress.totalPages} pages)...`
        : `Opening ${file.name}...`;
      updateUploadExperience(file, progress, "working");
      refreshPricingPreview();
    });
    if (state.analysisRunId !== analysisRunId) {
      return;
    }

    state.isAnalyzingPdf = false;
    state.analysisProgress = null;
    elements.fileName.textContent = `${file.name} analysed successfully.`;
    updateUploadExperience(file, null, "ready");
    updateJourneyStep("settings");
    refreshPricingPreview();
    document.dispatchEvent(new Event("printu:ready"));
    showToast(document.getElementById("voice").value === "meme" ? "Assignment secured. Panic reduced." : "Your PDF is ready for printing.");
  } catch (error) {
    if (state.analysisRunId !== analysisRunId) {
      return;
    }

    state.pdfAnalysis = null;
    state.isAnalyzingPdf = false;
    state.analysisProgress = null;
    refreshPricingPreview();
    elements.fileName.textContent = `${file.name} could not be analyzed.`;
    updateUploadExperience(file, null, "error");
    showToast(getFriendlyPdfAnalysisErrorMessage(error), true);
  }
}

function handleBlackWhiteModeChange() {
  if (elements.bwModeToggle.disabled) {
    elements.bwModeToggle.checked = state.forceBlackWhite;
    return;
  }

  state.forceBlackWhite = elements.bwModeToggle.checked;
  clearPaymentFeedback();
  clearCompletedOrderArtifacts();
  refreshPricingPreview();

  const summary = buildPricingSummary();
  const file = elements.fileInput.files[0];

  if (!summary) {
    return;
  }

  if (summary.convertedToBw && file) {
    showToast(
      `Black & White mode enabled. All pages will be converted and you save ${formatCurrency(
        summary.savingsPerCopy * summary.copies
      )} on this order.`
    );
  } else if (state.forceBlackWhite) {
    showToast("This PDF already appears to be black and white. The lower B/W pricing stays applied.");
  } else {
    showToast("Original color mix restored. The pricing and payment amount were updated automatically.");
  }

  if (state.currentOrder && isPendingPaymentSessionVisible()) {
    try {
      state.currentOrder = buildOrderFromForm({
        orderId: state.currentOrder.orderId,
        createdAt: state.currentOrder.createdAt,
      });
      renderPaymentSession({
        restartTimer: true,
        resetConfirmationFields: true,
        keepScroll: true,
      });
    } catch (error) {
      resetPendingPaymentSession();
      showToast(error.message, true);
    }
  }
}

function adjustCopies(delta) {
  const nextValue = Math.max(1, Math.min(100, getCopiesValue() + Number(delta || 0)));
  elements.copies.value = String(nextValue);
  elements.copies.dispatchEvent(new Event("input", { bubbles: true }));
}

function handleCopiesChange() {
  refreshPricingPreview();

  if (!state.pdfAnalysis || !isPendingPaymentSessionVisible()) {
    return;
  }

  try {
    state.currentOrder = buildOrderFromForm({
      orderId: state.currentOrder?.orderId,
      createdAt: state.currentOrder?.createdAt,
    });
    renderPaymentSession({
      restartTimer: true,
      resetConfirmationFields: true,
      keepScroll: true,
    });
    showToast("Copies changed. The detected pricing and payment amount were updated automatically.");
  } catch (error) {
    resetPendingPaymentSession();
    showToast(error.message, true);
  }
}

async function analyzePdf(file, onProgress = () => {}) {
  onProgress({
    processedPages: 0,
    totalPages: 0,
    bwPages: 0,
    colorPages: 0,
  });
  try {
    const response = await fetch("/api/pdf/analyze", {
      method: "POST",
      headers: {
        "Content-Type": "application/pdf",
        "X-File-Name": encodeURIComponent(file.name),
        "X-File-Size": String(file.size),
      },
      body: await file.arrayBuffer(),
    });
    const result = await readJsonResponse(response);

    if (!response.ok || !result.success || !result.analysis) {
      throw new Error(result.error || result.message || "Could not analyze the PDF.");
    }

    onProgress({
      processedPages: result.analysis.totalPages,
      totalPages: result.analysis.totalPages,
      bwPages: result.analysis.bwPages,
      colorPages: result.analysis.colorPages,
    });

    return result.analysis;
  } catch (error) {
    await loadPdfTools();

    return analyzePdfInBrowser(file, onProgress);
  }
}

async function analyzePdfInBrowser(file, onProgress = () => {}) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const pdf = await window.pdfjsLib.getDocument({ isEvalSupported: false, data: bytes }).promise;
  let bwPages = 0;
  let colorPages = 0;

  onProgress({
    processedPages: 0,
    totalPages: pdf.numPages,
    bwPages,
    colorPages,
  });
  await yieldToBrowser();

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const isColor = await detectPageColor(page);
    page.cleanup?.();

    if (isColor) {
      colorPages += 1;
    } else {
      bwPages += 1;
    }

    if (pageNumber === 1 || pageNumber === pdf.numPages || pageNumber % 3 === 0) {
      onProgress({
        processedPages: pageNumber,
        totalPages: pdf.numPages,
        bwPages,
        colorPages,
      });
      await yieldToBrowser();
    }
  }

  return {
    totalPages: pdf.numPages,
    bwPages,
    colorPages,
  };
}

async function detectPageColor(page) {
  const viewport = page.getViewport({ scale: 0.22 });
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) {
    throw new Error("Canvas is not available for PDF analysis.");
  }

  canvas.width = Math.max(56, Math.floor(viewport.width));
  canvas.height = Math.max(56, Math.floor(viewport.height));

  await page.render({
    canvasContext: context,
    viewport,
  }).promise;

  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  let colorPixels = 0;
  let visiblePixels = 0;
  const sampleStride = 32;
  const colorRatioThreshold = 0.04;

  for (let index = 0; index < data.length; index += sampleStride) {
    const r = data[index];
    const g = data[index + 1];
    const b = data[index + 2];
    const a = data[index + 3];

    if (a < 120) {
      continue;
    }

    visiblePixels += 1;
    if (Math.abs(r - g) > 12 || Math.abs(g - b) > 12 || Math.abs(r - b) > 12) {
      colorPixels += 1;
      if (visiblePixels >= 140 && colorPixels / visiblePixels > colorRatioThreshold) {
        canvas.width = 0;
        canvas.height = 0;
        return true;
      }
    }
  }

  canvas.width = 0;
  canvas.height = 0;
  return visiblePixels > 0 && colorPixels / visiblePixels > colorRatioThreshold;
}

function handleOrderReview(event) {
  event.preventDefault();

  try {
    state.currentOrder = buildOrderFromForm();
    state.paymentMethod = "upi";
    updateJourneyStep("payment");
    renderPaymentSession({
      restartTimer: true,
      resetConfirmationFields: true,
      keepScroll: false,
    });
  } catch (error) {
    showToast(error.message, true);
  }
}

function buildOrderFromForm(existingMeta = {}) {
  const file = elements.fileInput.files[0];
  if (!file || !isPdfFile(file)) {
    throw new Error("Please upload a PDF before continuing.");
  }

  if (!state.pdfAnalysis) {
    throw new Error("Please wait for the PDF analysis to finish before continuing.");
  }

  const customerName = elements.name.value.trim();
  const customerPhone = elements.phone.value.trim();
  const customerEmail = elements.email.value.trim();
  const paperSize = elements.paperSize.value;
  const printSide = document.querySelector('input[name="printSide"]:checked')?.value || "Single-sided";
  const orientation = document.querySelector('input[name="orientation"]:checked')?.value || "Portrait";
  const binding = elements.binding?.value || "No binding";
  const staple = elements.staple?.checked ? "Stapled" : "No staple";
  const pageRange = elements.pageRange?.value.trim() || "All pages";
  const customerNotes = elements.notes.value.trim();
  const settingsNote = `Print settings: ${printSide}; ${orientation}; ${binding}; ${staple}; Pages: ${pageRange}.`;
  const notes = customerNotes ? `${settingsNote} Customer note: ${customerNotes}` : settingsNote;

  if (!customerName || !customerPhone || !customerEmail) {
    throw new Error("Please fill in customer name, phone, and email.");
  }

  const pricing = buildPricingSummary();
  if (!pricing) {
    throw new Error("The PDF analysis is missing. Please upload the PDF again.");
  }

  return {
    orderId: existingMeta.orderId || createOrderId(),
    createdAt: existingMeta.createdAt || new Date().toISOString(),
    customer: {
      name: customerName,
      phone: customerPhone,
      email: customerEmail,
    },
    document: {
      fileName: file.name,
      pagesLabel: pricing.convertedToBw
        ? `${pricing.totalPages} total (all pages converted to B/W for printing)`
        : `${pricing.totalPages} total (${pricing.bwPages} B/W + ${pricing.colorPages} Color)`,
      totalPages: pricing.totalPages,
      copies: pricing.copies,
      paperSize,
      notes,
      printSide,
      orientation,
      binding,
      staple: elements.staple?.checked || false,
      pageRange,
      colorType: pricing.convertedToBw ? "bw-only" : "mixed",
      bwPages: pricing.bwPages,
      colorPages: pricing.colorPages,
      originalBwPages: pricing.originalBwPages,
      originalColorPages: pricing.originalColorPages,
      bwPagePrice: APP_CONFIG.pricing.bw,
      colorPagePrice: APP_CONFIG.pricing.color,
      bwCostPerCopy: pricing.bwCostPerCopy,
      colorCostPerCopy: pricing.colorCostPerCopy,
      pricePerCopy: pricing.totalPerCopy,
      printSubtotal: pricing.printSubtotal,
      serviceCharge: pricing.serviceCharge,
      minimumOrderCharge: pricing.minimumOrderCharge,
      minimumChargeAdjustment: pricing.minimumChargeAdjustment,
      printMode: pricing.convertedToBw ? "bw-only" : "original",
      printModeLabel: pricing.printModeLabel,
      convertedToBw: pricing.convertedToBw,
      savingsPerCopy: pricing.savingsPerCopy,
    },
    amount: pricing.grandTotal,
  };
}

function priceForCopies(printSubtotal, serviceChargeConfig = getServiceChargeConfig()) {
  const serviceCharge = serviceChargeConfig.enabled && printSubtotal > 0 ? serviceChargeConfig.fixed : 0;
  const subtotalWithService = printSubtotal + serviceCharge;
  const minimumChargeAdjustment = printSubtotal > 0
    ? Math.max(0, serviceChargeConfig.minimumOrder - subtotalWithService)
    : 0;
  return { serviceCharge, minimumChargeAdjustment, grandTotal: subtotalWithService + minimumChargeAdjustment };
}

function updateDeskEstimate() {
  const fields = ["estimateBw", "estimateColor"].map(id => document.getElementById(id));
  const output = document.getElementById("estimateTotal");
  if (fields.some(field => !field.validity.valid)) {
    output.textContent = "Enter whole page counts of zero or more.";
    return;
  }
  const subtotal = Number(fields[0].value) * APP_CONFIG.pricing.bw + Number(fields[1].value) * APP_CONFIG.pricing.color;
  output.textContent = "Estimate " + formatCurrency(priceForCopies(subtotal).grandTotal);
}

function buildPricingSummary() {
  if (!state.pdfAnalysis) {
    return null;
  }

  const serviceChargeConfig = getServiceChargeConfig();
  const copies = getCopiesValue();
  const originalBwPages = state.pdfAnalysis.bwPages;
  const originalColorPages = state.pdfAnalysis.colorPages;
  const useBlackWhiteOnly = state.forceBlackWhite && (originalColorPages < 1 || hasBlackWhiteConversionTools());
  const bwPages = useBlackWhiteOnly ? state.pdfAnalysis.totalPages : originalBwPages;
  const colorPages = useBlackWhiteOnly ? 0 : originalColorPages;
  const bwCostPerCopy = bwPages * APP_CONFIG.pricing.bw;
  const colorCostPerCopy = colorPages * APP_CONFIG.pricing.color;
  const totalPerCopy = bwCostPerCopy + colorCostPerCopy;
  const printSubtotal = totalPerCopy * copies;
  const { serviceCharge, minimumChargeAdjustment, grandTotal } = priceForCopies(printSubtotal, serviceChargeConfig);
  const savingsPerCopy = useBlackWhiteOnly
    ? originalColorPages * Math.max(APP_CONFIG.pricing.color - APP_CONFIG.pricing.bw, 0)
    : 0;
  const convertedToBw = useBlackWhiteOnly && originalColorPages > 0;

  return {
    copies,
    bwPages,
    colorPages,
    totalPages: state.pdfAnalysis.totalPages,
    originalBwPages,
    originalColorPages,
    bwCostPerCopy,
    colorCostPerCopy,
    totalPerCopy,
    printSubtotal,
    serviceCharge,
    minimumOrderCharge: serviceChargeConfig.minimumOrder,
    minimumChargeAdjustment,
    grandTotal,
    savingsPerCopy,
    convertedToBw,
    useBlackWhiteOnly,
    printModeLabel: convertedToBw
      ? "Black & White only"
      : originalColorPages > 0
        ? "Original color mix"
        : "Black & White",
  };
}

function refreshPricingPreview() {
  const summary = buildPricingSummary();

  if (state.isAnalyzingPdf) {
    renderAnalysisLoadingState();
    updateBlackWhiteModeUi(null);
    return;
  }

  if (!summary) {
    elements.costDisplay.classList.add("is-hidden");
    elements.costDisplay.classList.remove("is-analyzing");
    elements.analysisBadgeText.classList.remove("is-working");
    elements.analysisBadgeText.textContent = "Calculated from uploaded PDF";
    elements.copiesPreview.textContent = String(getCopiesValue());
    elements.totalPrice.textContent = formatCurrency(0);
    if (elements.printSubtotalLine) elements.printSubtotalLine.textContent = formatCurrency(0);
    if (elements.serviceChargePricingLine) {
      elements.serviceChargePricingLine.textContent = "No service charge applied";
      elements.serviceChargePricingLine.closest(".breakdown-row")?.classList.add("is-hidden");
    }
    if (elements.minimumOrderPricingLine) {
      elements.minimumOrderPricingLine.textContent = "Minimum order charge already met";
      elements.minimumOrderPricingLine.closest(".breakdown-row")?.classList.add("is-hidden");
    }
    elements.grandTotalLine.textContent = formatCurrency(0);
    updateBlackWhiteModeUi(null);
    return;
  }

  elements.bwCount.textContent = String(summary.bwPages);
  elements.colorCount.textContent = String(summary.colorPages);
  elements.totalPages.textContent = String(summary.totalPages);
  elements.copiesPreview.textContent = String(summary.copies);
  elements.costPerCopy.textContent = formatCurrency(summary.totalPerCopy);
  elements.totalPrice.textContent = formatCurrency(summary.grandTotal);
  elements.analysisBadgeText.textContent = summary.convertedToBw
    ? "B/W-only print-ready mode"
    : "Calculated from uploaded PDF";
  elements.bwPricingLine.textContent =
    `${summary.bwPages} pages x ${formatCurrency(APP_CONFIG.pricing.bw)} = ${formatCurrency(summary.bwCostPerCopy)} per copy`;
  elements.colorPricingLine.textContent = summary.convertedToBw
    ? "Color charges removed. All pages will be converted into black and white for printing."
    : `${summary.colorPages} pages x ${formatCurrency(APP_CONFIG.pricing.color)} = ${formatCurrency(summary.colorCostPerCopy)} per copy`;
  if (elements.printSubtotalLine) {
    elements.printSubtotalLine.textContent =
      `${formatCurrency(summary.totalPerCopy)} x ${summary.copies} copies = ${formatCurrency(summary.printSubtotal)}`;
  }
  if (elements.serviceChargePricingLine) {
    const showServiceCharge = summary.serviceCharge > 0;
    elements.serviceChargePricingLine.closest(".breakdown-row")?.classList.toggle("is-hidden", !showServiceCharge);
    elements.serviceChargePricingLine.textContent = showServiceCharge
      ? `Service charge = ${formatCurrency(summary.serviceCharge)}`
      : "No service charge applied";
  }
  if (elements.minimumOrderPricingLine) {
    const showMinimumTopup = summary.minimumChargeAdjustment > 0;
    elements.minimumOrderPricingLine.closest(".breakdown-row")?.classList.toggle("is-hidden", !showMinimumTopup);
    elements.minimumOrderPricingLine.textContent = showMinimumTopup
      ? `Minimum order top-up = ${formatCurrency(summary.minimumChargeAdjustment)}`
      : "Minimum order charge already met";
  }
  elements.grandTotalLine.textContent = summary.convertedToBw
    ? `${formatCurrency(summary.printSubtotal)} + fees = ${formatCurrency(summary.grandTotal)} | You save ${formatCurrency(
        summary.savingsPerCopy * summary.copies
      )}`
    : `Total payable = ${formatCurrency(summary.grandTotal)}`;
  elements.costDisplay.classList.remove("is-analyzing");
  elements.analysisBadgeText.classList.remove("is-working");
  elements.costDisplay.classList.remove("is-hidden");
  updateBlackWhiteModeUi(summary);
}

function renderAnalysisLoadingState() {
  const progress = state.analysisProgress || {};
  const processedPages = Number(progress.processedPages || 0);
  const totalPages = Number(progress.totalPages || 0);

  elements.analysisBadgeText.textContent = totalPages
    ? `Analyzing ${processedPages}/${totalPages} pages`
    : "Opening PDF...";
  elements.analysisBadgeText.classList.add("is-working");
  elements.bwCount.textContent = String(progress.bwPages || 0);
  elements.colorCount.textContent = String(progress.colorPages || 0);
  elements.totalPages.textContent = totalPages > 0 ? String(totalPages) : "--";
  elements.copiesPreview.textContent = String(getCopiesValue());
  elements.costPerCopy.textContent = "Calculating...";
  elements.totalPrice.textContent = "Calculating...";
  elements.bwPricingLine.textContent = totalPages > 0
    ? `${processedPages} of ${totalPages} pages scanned for exact pricing.`
    : "Opening the PDF and reading the page count...";
  elements.colorPricingLine.textContent =
    "Please wait a moment. The system is checking each page to separate black & white pages from color pages.";
  if (elements.printSubtotalLine) elements.printSubtotalLine.textContent = "Subtotal will appear after scanning.";
  if (elements.serviceChargePricingLine) {
    elements.serviceChargePricingLine.textContent = "Service charge will appear after scanning.";
    elements.serviceChargePricingLine.closest(".breakdown-row")?.classList.add("is-hidden");
  }
  if (elements.minimumOrderPricingLine) {
    elements.minimumOrderPricingLine.textContent = "Minimum order check will appear after scanning.";
    elements.minimumOrderPricingLine.closest(".breakdown-row")?.classList.add("is-hidden");
  }
  elements.grandTotalLine.textContent = "Price will appear automatically as soon as the scan finishes.";
  elements.costDisplay.classList.add("is-analyzing");
  elements.costDisplay.classList.remove("is-hidden");
}

function renderPaymentSession({ restartTimer, resetConfirmationFields, keepScroll }) {
  const order = state.currentOrder;
  if (!order) {
    return;
  }

  elements.paymentAmount.textContent = formatCurrency(order.amount);
  elements.orderIdDisplay.textContent = order.orderId;
  const feeSummary = [
    Number(order.document?.serviceCharge || 0) > 0 ? `${formatCurrency(order.document.serviceCharge)} service charge` : "",
    Number(order.document?.minimumChargeAdjustment || 0) > 0 ? `${formatCurrency(order.document.minimumChargeAdjustment)} minimum top-up` : "",
  ].filter(Boolean).join(" + ");
  elements.paymentDetails.textContent =
    `${order.document.bwPages} B/W pages + ${order.document.colorPages} color pages | ` +
    `${order.document.copies} copies | ${formatCurrency(order.document.pricePerCopy)} per copy | ${getOrderPrintModeLabel(order)}` +
    (feeSummary ? ` | ${feeSummary}` : "");

  elements.paymentSection.classList.remove("is-hidden");
  elements.paymentSuccess.classList.add("is-hidden");
  elements.timerChip.classList.remove("is-expired");
  state.isSubmittingPayment = false;
  state.isLaunchingRazorpay = false;

  if (resetConfirmationFields) {
    elements.paymentApp.value = "";
    elements.transactionId.value = "";
    elements.payerUpiId.value = "";
    elements.gpayLaunchButton.disabled = false;
    elements.phonePeLaunchButton.disabled = false;
    elements.paytmLaunchButton.disabled = false;
    elements.bhimLaunchButton.disabled = false;
    elements.otherUpiLaunchButton.disabled = false;
    elements.confirmPaymentButton.disabled = false;
    elements.upiLaunchButton.disabled = false;
    elements.copyUpiButton.disabled = false;
    elements.paymentApp.disabled = false;
    elements.transactionId.disabled = false;
    elements.payerUpiId.disabled = false;
  }

  clearPaymentFeedback();
  setPaymentSessionState(true);
  updateJourneyStep("payment");
  setPaymentProgress("pay");
  setPaymentMethod(state.paymentMethod || "upi");
  createUpiQr();
  prepareRazorpayCheckoutState();
  updatePaymentAttemptUi();

  if (restartTimer && state.paymentMethod === "upi") {
    startPaymentTimer();
  } else if (state.paymentMethod !== "upi") {
    window.clearInterval(state.timerIntervalId);
    state.timerExpired = false;
    elements.timerChip.classList.remove("is-expired");
  }

  if (!keepScroll) {
    scrollToElementWithHeaderOffset(elements.paymentSection, { duration: 420 });
  }
}

function setPaymentSessionState(isActive) {
  document.body.classList.toggle("has-active-payment-session", Boolean(isActive));
}

function getStickyHeaderOffset() {
  const header = document.querySelector(".site-header");
  const headerHeight = header ? header.getBoundingClientRect().height : 0;
  return headerHeight + 18;
}

function scrollToElementWithHeaderOffset(element, options = {}) {
  if (!element) {
    return;
  }

  const top = Math.max(
    0,
    window.scrollY + element.getBoundingClientRect().top - getStickyHeaderOffset() - Number(options.extraOffset || 0)
  );
  const duration = Math.max(0, Number(options.duration || 460));
  const prefersReducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  const focusTarget = options.focusTarget || null;

  highlightScrollTarget(element);

  if (prefersReducedMotion || duration < 80 || typeof window.requestAnimationFrame !== "function") {
    window.scrollTo(0, top);
    if (focusTarget) {
      focusTarget.focus({ preventScroll: true });
    }
    return;
  }

  const startY = window.scrollY;
  const delta = top - startY;
  if (Math.abs(delta) < 2) {
    if (focusTarget) {
      focusTarget.focus({ preventScroll: true });
    }
    return;
  }

  window.cancelAnimationFrame(state.scrollAnimationFrameId);
  const startTime = performance.now();

  const step = (currentTime) => {
    const progress = Math.min(1, (currentTime - startTime) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    window.scrollTo(0, Math.round(startY + delta * eased));

    if (progress < 1) {
      state.scrollAnimationFrameId = window.requestAnimationFrame(step);
      return;
    }

    state.scrollAnimationFrameId = null;
    if (focusTarget) {
      focusTarget.focus({ preventScroll: true });
    }
  };

  state.scrollAnimationFrameId = window.requestAnimationFrame(step);
}

function highlightScrollTarget(element) {
  if (!element) {
    return;
  }

  element.classList.remove("scroll-target-glow");
  window.clearTimeout(state.scrollTargetTimerId);
  window.requestAnimationFrame(() => {
    element.classList.add("scroll-target-glow");
  });
  state.scrollTargetTimerId = window.setTimeout(() => {
    element.classList.remove("scroll-target-glow");
  }, 1300);
}

function handleQuickScrollLink(event) {
  const link = event.currentTarget;
  const targetId = link?.dataset?.scrollTarget;
  const target = targetId ? document.getElementById(targetId) : null;

  if (!target) {
    return;
  }

  event.preventDefault();
  closeMobileMenu();
  history.replaceState(null, "", `#${targetId}`);
  scrollToElementWithHeaderOffset(target, {
    duration: 380,
  });
  window.setTimeout(updateMobileNavActive, 420);
}

function setPaymentProgress(step) {
  const orderedSteps = ["review", "pay", "receipt"];
  const activeIndex = orderedSteps.indexOf(step);

  elements.paymentProgressItems.forEach((item) => {
    const itemIndex = orderedSteps.indexOf(item.dataset.paymentStep);
    item.classList.toggle("is-active", itemIndex === activeIndex);
    item.classList.toggle("is-complete", itemIndex > -1 && itemIndex < activeIndex);
  });
}

function buildUpiLink() {
  if (!state.currentOrder) {
    return "";
  }

  return buildUpiUri();
}

function buildUpiParams() {
  if (!state.currentOrder) {
    return new URLSearchParams();
  }

  const orderReference = String(state.currentOrder.orderId || "").replace(/[^A-Z0-9]/gi, "").slice(0, 35);
  const params = {
    pa: APP_CONFIG.upiId,
    pn: APP_CONFIG.upiPayeeName || APP_CONFIG.businessName,
    am: state.currentOrder.amount.toFixed(2),
    cu: "INR",
    tn: orderReference ? `RP-${orderReference}` : "Rahul-Prints",
  };

  if (orderReference) {
    params.tr = orderReference;
  }

  if (APP_CONFIG.upiMerchantCode) {
    params.mc = APP_CONFIG.upiMerchantCode;
  }

  return new URLSearchParams(params);
}

function buildUpiUri({ scheme = "upi", path = "pay" } = {}) {
  return `${scheme}://${path}?${buildUpiParams().toString()}`;
}

function buildUpiQrImageUrl(upiLink) {
  const qrUrl = new URL("/api/upi/qr", window.location.origin);
  qrUrl.searchParams.set("data", upiLink);
  return qrUrl.toString();
}

function createPaymentAttemptId() {
  const stamp = Date.now();
  const random = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `PA${stamp}${random}`;
}

async function postJson(url, payload) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const result = await readJsonResponse(response);
  if (!response.ok || !result.success) {
    throw new Error(
      result.error ||
      result.message ||
      `Request failed for ${url}.`
    );
  }

  return result;
}

function syncPaymentAttemptStart(attempt) {
  if (!attempt?.attemptId || !state.currentOrder) {
    return;
  }

  const payload = {
    attemptId: attempt.attemptId,
    orderId: state.currentOrder.orderId,
    amount: state.currentOrder.amount,
    appKey: attempt.appKey,
    appLabel: attempt.appLabel,
    upiId: APP_CONFIG.upiId,
    payeeName: APP_CONFIG.upiPayeeName || APP_CONFIG.businessName,
    upiLink: state.currentOrder.payment?.upiLink || buildUpiLink(),
    status: attempt.status || "initiated",
    createdAt: attempt.createdAt,
    expiresAt: new Date(state.paymentExpiresAt || (Date.now() + APP_CONFIG.paymentTimeoutMinutes * 60 * 1000)).toISOString(),
    browserInfo: navigator.userAgent || "",
  };

  void postJson("/api/payment-attempts/start", payload)
    .then((result) => {
      if (state.externalPaymentAttempt?.attemptId === attempt.attemptId && result.attempt) {
        state.externalPaymentAttempt = {
          ...state.externalPaymentAttempt,
          ...result.attempt,
        };
      }
    })
    .catch((error) => {
      console.warn("Could not start payment attempt tracking:", error.message);
    });
}

function syncPaymentAttemptUpdate(status, extras = {}) {
  const attempt = state.externalPaymentAttempt;
  if (!attempt?.attemptId) {
    return Promise.resolve(null);
  }

  const nextAttempt = {
    ...attempt,
    status,
    reason: extras.reason || attempt.reason || "",
  };
  state.externalPaymentAttempt = nextAttempt;
  updatePaymentAttemptUi();

  return postJson("/api/payment-attempts/update", {
    attemptId: attempt.attemptId,
    status,
    appLabel: extras.appLabel || attempt.appLabel,
    reason: extras.reason || attempt.reason || "",
    transactionId: extras.transactionId || "",
    payerUpiId: extras.payerUpiId || "",
    confirmationMessage: extras.confirmationMessage || "",
  }).then((result) => {
    if (state.externalPaymentAttempt?.attemptId === attempt.attemptId && result.attempt) {
      state.externalPaymentAttempt = {
        ...state.externalPaymentAttempt,
        ...result.attempt,
      };
      updatePaymentAttemptUi();
    }
    return result.attempt || null;
  }).catch((error) => {
    console.warn("Could not update payment attempt tracking:", error.message);
    return null;
  });
}

function requiresManualOutcomeSelection(attempt = state.externalPaymentAttempt) {
  if (!attempt || !attempt.returned) {
    return false;
  }

  if (attempt.appKey === "generic-upi") {
    return false;
  }

  return !["success-selected", "confirmation-submitted", "confirmed"].includes(String(attempt.status || ""));
}

function updatePaymentAttemptUi() {
  const attempt = state.externalPaymentAttempt;
  const showActions = Boolean(
    attempt &&
    attempt.returned &&
    !["confirmed", "cancelled", "expired"].includes(String(attempt.status || ""))
  );

  if (elements.paymentAttemptActions) {
    elements.paymentAttemptActions.classList.toggle("is-hidden", !showActions);
  }

  const activeStatus = String(attempt?.status || "");
  if (elements.paymentSucceededButton) {
    elements.paymentSucceededButton.classList.toggle("is-active", activeStatus === "success-selected");
  }
  if (elements.paymentFailedButton) {
    elements.paymentFailedButton.classList.toggle("is-active", activeStatus === "failed-selected");
  }
  if (elements.paymentPendingButton) {
    elements.paymentPendingButton.classList.toggle("is-active", activeStatus === "pending-selected");
  }

  const disableManualConfirmation =
    ["failed-selected", "pending-selected"].includes(activeStatus) ||
    (requiresManualOutcomeSelection(attempt) &&
      !["success-selected", "confirmation-submitted", "confirmed"].includes(activeStatus));

  if (elements.transactionId) {
    elements.transactionId.disabled = disableManualConfirmation;
  }
  if (elements.payerUpiId) {
    elements.payerUpiId.disabled = disableManualConfirmation;
  }
  if (elements.paymentApp) {
    elements.paymentApp.disabled = disableManualConfirmation;
  }
  if (elements.confirmPaymentButton) {
    elements.confirmPaymentButton.disabled = disableManualConfirmation || state.timerExpired;
  }
}

function isAndroidDevice() {
  return /android/i.test(navigator.userAgent || "");
}

function isIosDevice() {
  const userAgent = navigator.userAgent || "";
  return /iphone|ipad|ipod/i.test(userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function isMobileDevice() {
  return isAndroidDevice() || isIosDevice();
}

function getPaymentDeviceProfile() {
  if (isAndroidDevice()) {
    return DEVICE_PAYMENT_PROFILES.android;
  }

  if (isIosDevice()) {
    return DEVICE_PAYMENT_PROFILES.ios;
  }

  return DEVICE_PAYMENT_PROFILES.desktop;
}

function getPreferredUpiAppLabel() {
  return UPI_APP_CONFIG[state.preferredUpiAppKey]?.label || "";
}

function getPrimaryUpiActionLabel(profile = getPaymentDeviceProfile()) {
  if (profile.key === "ios") {
    const preferredLabel = getPreferredUpiAppLabel();
    if (preferredLabel && state.preferredUpiAppKey !== "other") {
      return `Open ${preferredLabel}`;
    }
  }

  return profile.primaryButtonLabel;
}

function updateDeviceAwarePaymentUi() {
  const profile = getPaymentDeviceProfile();
  document.documentElement.dataset.paymentDevice = profile.key;

  if (elements.qrTitleText) {
    elements.qrTitleText.textContent = profile.heroTitle;
  }
  if (elements.upiPanelCopyText) {
    elements.upiPanelCopyText.textContent = profile.heroCopy;
  }
  if (elements.paymentDeviceBadge) {
    elements.paymentDeviceBadge.textContent = profile.badge;
  }
  if (elements.paymentDeviceTitle) {
    elements.paymentDeviceTitle.textContent = profile.deviceTitle;
  }
  if (elements.paymentDeviceSummary) {
    elements.paymentDeviceSummary.textContent = profile.deviceSummary;
  }
  if (elements.qrLauncherNoteText) {
    elements.qrLauncherNoteText.textContent = profile.qrNote;
  }
  if (elements.upiLaunchButtonLabel) {
    elements.upiLaunchButtonLabel.textContent = getPrimaryUpiActionLabel(profile);
  }
  if (elements.upiLaunchButtonIcon) {
    elements.upiLaunchButtonIcon.className = `fas ${profile.key === "desktop" ? "fa-link" : "fa-mobile-screen-button"}`;
  }
  if (elements.mobileUpiLabel) {
    elements.mobileUpiLabel.textContent = profile.mobileAppsLabel;
  }
  if (elements.upiLaunchHelpText) {
    elements.upiLaunchHelpText.textContent = profile.launchHelp;
  }
  if (elements.paymentFlowStepOne) {
    elements.paymentFlowStepOne.textContent = profile.steps[0];
  }
  if (elements.paymentFlowStepTwo) {
    elements.paymentFlowStepTwo.textContent = profile.steps[1];
  }
  if (elements.paymentFlowStepThree) {
    elements.paymentFlowStepThree.textContent = profile.steps[2];
  }
  if (elements.mobileUpiApps) {
    elements.mobileUpiApps.classList.toggle("is-hidden", !profile.showQuickPayApps);
    elements.mobileUpiApps.setAttribute("aria-hidden", profile.showQuickPayApps ? "false" : "true");
  }
  if (elements.qrLauncherButton) {
    elements.qrLauncherButton.setAttribute("aria-label", profile.qrAriaLabel);
  }
}

function bringQuickPayAppsIntoView() {
  if (!elements.mobileUpiApps || elements.mobileUpiApps.classList.contains("is-hidden")) {
    return;
  }

  pulseUpiAppOptions();
  scrollToElementWithHeaderOffset(elements.mobileUpiApps, {
    duration: 240,
  });
}

function pulseUpiAppOptions() {
  if (!elements.mobileUpiApps || elements.mobileUpiApps.classList.contains("is-hidden")) {
    return;
  }

  elements.mobileUpiApps.classList.remove("is-emphasized");
  window.clearTimeout(state.upiOptionsPulseTimerId);
  window.requestAnimationFrame(() => {
    elements.mobileUpiApps.classList.add("is-emphasized");
  });
  state.upiOptionsPulseTimerId = window.setTimeout(() => {
    elements.mobileUpiApps.classList.remove("is-emphasized");
  }, 1600);
}

function handleQuickPayLauncher() {
  if (getPaymentDeviceProfile().key === "desktop") {
    showPaymentFeedback(getPaymentDeviceProfile().defaultFeedback, "info");
    return;
  }

  launchUpiApp();
}

function handleQuickPayLauncherKeydown(event) {
  if (event.key !== "Enter" && event.key !== " ") {
    return;
  }

  event.preventDefault();
  launchUpiApp();
}

function buildPreferredUpiLaunchLink(appKey) {
  const appConfig = UPI_APP_CONFIG[appKey];
  if (!appConfig) {
    return buildUpiLink();
  }

  if (isAndroidDevice()) {
    // Some Android payment apps reject package-forced intent:// launches even when the
    // same payment succeeds from a normal upi:// handoff or QR scan.
    return buildUpiLink();
  }

  if (appKey === "gpay") {
    return buildUpiUri({
      scheme: "gpay",
      path: "upi/pay",
    });
  }

  if (isIosDevice() && appConfig.iosScheme) {
    return buildUpiUri({
      scheme: appConfig.iosScheme,
      path: appConfig.iosPath || "pay",
    });
  }

  return buildUpiLink();
}

function navigateToDeepLink(url) {
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.rel = "noopener";
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

function openUpiLink(preferredLink, fallbackLink = "") {
  window.clearTimeout(state.upiFallbackTimerId);

  if (!preferredLink) {
    return;
  }

  let appOpened = false;
  const handleVisibilityChange = () => {
    if (document.hidden) {
      appOpened = true;
      window.clearTimeout(state.upiFallbackTimerId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    }
  };

  document.addEventListener("visibilitychange", handleVisibilityChange);

  if (fallbackLink && fallbackLink !== preferredLink) {
    state.upiFallbackTimerId = window.setTimeout(() => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (!appOpened && !document.hidden) {
        window.location.href = fallbackLink;
      }
    }, UPI_APP_FALLBACK_DELAY_MS);
  }

  navigateToDeepLink(preferredLink);

  window.setTimeout(() => {
    document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, 2200);
}

function createUpiQr() {
  elements.qrCode.innerHTML = "";

  const upiLink = buildUpiLink();
  state.currentOrder.payment = {
    method: "upi",
    app: "",
    transactionId: "",
    payerUpiId: "",
    paidAt: "",
    upiLink,
    attemptId: "",
    customerReportedStatus: "",
    failureReason: "",
  };

  if (!upiLink) {
    elements.qrCode.innerHTML = "<p>QR generation failed. Use the UPI button instead.</p>";
    showToast("QR code could not be generated.", true);
    return;
  }

  const qrImage = document.createElement("img");
  qrImage.src = buildUpiQrImageUrl(upiLink);
  qrImage.alt = "UPI payment QR code";
  qrImage.width = 220;
  qrImage.height = 220;
  qrImage.decoding = "async";

  qrImage.addEventListener("error", () => {
    elements.qrCode.innerHTML = "<p>QR generation failed. Use the UPI button instead.</p>";
    showToast("QR code could not be generated.", true);
  });

  elements.qrCode.appendChild(qrImage);
}

function startPaymentTimer() {
  window.clearInterval(state.timerIntervalId);
  state.timerExpired = false;
  state.paymentExpiresAt = Date.now() + APP_CONFIG.paymentTimeoutMinutes * 60 * 1000;
  updateTimerDisplay();
  state.timerIntervalId = window.setInterval(updateTimerDisplay, 1000);
}

function updateTimerDisplay() {
  const remainingMs = Math.max(0, state.paymentExpiresAt - Date.now());
  const minutes = Math.floor(remainingMs / 60000);
  const seconds = Math.floor((remainingMs % 60000) / 1000);
  elements.paymentTimer.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  if (remainingMs > 0) {
    return;
  }

  state.timerExpired = true;
  window.clearInterval(state.timerIntervalId);
  elements.timerChip.classList.add("is-expired");
  elements.gpayLaunchButton.disabled = true;
  elements.phonePeLaunchButton.disabled = true;
  elements.paytmLaunchButton.disabled = true;
  elements.bhimLaunchButton.disabled = true;
  elements.otherUpiLaunchButton.disabled = true;
  elements.confirmPaymentButton.disabled = true;
  elements.upiLaunchButton.disabled = true;
  elements.copyUpiButton.disabled = true;
  if (state.externalPaymentAttempt?.attemptId) {
    void syncPaymentAttemptUpdate("expired", {
      appLabel: state.externalPaymentAttempt.appLabel,
      confirmationMessage: "Payment session expired before confirmation.",
    });
  }
  showPaymentFeedback(
    "Payment session expired. Review the order again to generate a fresh amount and QR code before confirming.",
    "error"
  );
}

function setPaymentMethod(method) {
  state.paymentMethod = "upi";
  elements.methodTabs.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.method === "upi");
  });
  elements.upiPanel.classList.remove("is-hidden");
  if (elements.codPanel) {
    elements.codPanel.classList.add("is-hidden");
  }
  elements.timerChip.classList.remove("is-hidden");
  showDefaultPaymentFeedback();
  refreshRazorpayButton();
  updatePaymentAttemptUi();
}

async function createRazorpayOrder() {
  const response = await fetch("/api/payments/razorpay/order", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(state.currentOrder),
  });

  const result = await readJsonResponse(response);
  if (!response.ok || !result.success) {
    throw new Error(
      result.error ||
      result.message ||
      "Could not start Razorpay checkout right now."
    );
  }

  return result;
}

async function launchRazorpayCheckout() {
  if (!state.currentOrder) {
    showPaymentFeedback("Please review the order details first so the correct payment amount is generated.", "error");
    return;
  }

  if (state.timerExpired) {
    showPaymentFeedback("The payment timer expired. Review the order again to generate a fresh amount.", "error");
    return;
  }

  if (!isRazorpayReady()) {
    showPaymentFeedback("Razorpay is not configured on the server yet. Add the Razorpay keys and try again.", "error");
    return;
  }

  if (state.isLaunchingRazorpay) {
    showPaymentFeedback("Secure checkout is already being prepared. Please wait a moment.", "info");
    return;
  }

  state.isLaunchingRazorpay = true;
  refreshRazorpayButton();

  let checkoutOpened = false;
  try {
    showPaymentFeedback("Preparing secure Razorpay checkout...", "working");
    await loadCheckoutScript("https://checkout.razorpay.com/v1/checkout.js");
    const checkout = await createRazorpayOrder();

    state.currentOrder.payment = {
      ...state.currentOrder.payment,
      method: "razorpay",
      app: "Razorpay Checkout",
      razorpayOrderId: checkout.razorpayOrderId,
      verificationStatus: "checkout-opened",
    };

    const options = {
      key: checkout.keyId,
      amount: checkout.amount,
      currency: checkout.currency || "INR",
      name: APP_CONFIG.businessName,
      description: `Rahul Prints order ${state.currentOrder.orderId}`,
      order_id: checkout.razorpayOrderId,
      prefill: {
        name: state.currentOrder.customer.name,
        email: state.currentOrder.customer.email,
        contact: normalisePhone(state.currentOrder.customer.phone),
      },
      notes: {
        appOrderId: state.currentOrder.orderId,
        documentName: state.currentOrder.document.fileName,
      },
      theme: {
        color: "#6743a4",
      },
      modal: {
        ondismiss: () => {
          state.isLaunchingRazorpay = false;
          refreshRazorpayButton();
          showPaymentFeedback(
            "Razorpay checkout was closed before the payment finished. You can reopen it and try again.",
            "warning"
          );
        },
      },
      handler: async (response) => {
        state.isLaunchingRazorpay = false;
        refreshRazorpayButton();
        state.currentOrder.payment = {
          ...state.currentOrder.payment,
          method: "razorpay",
          app: "Razorpay Checkout",
          transactionId: response.razorpay_payment_id || "",
          paidAt: new Date().toISOString(),
          razorpayOrderId: checkout.razorpayOrderId,
          razorpayPaymentId: response.razorpay_payment_id || "",
          razorpaySignature: response.razorpay_signature || "",
          verificationStatus: "checkout-success",
        };

        showPaymentFeedback("Payment received from Razorpay. Verifying the payment and generating your receipt.", "working");
        await submitOrderConfirmation();
      },
    };

    const razorpay = new window.Razorpay(options);
    if (typeof razorpay.on === "function") {
      razorpay.on("payment.failed", (event) => {
        state.isLaunchingRazorpay = false;
        refreshRazorpayButton();
        const description = event?.error?.description || event?.error?.reason || event?.error?.code || "";
        showPaymentFeedback(
          description
            ? `Razorpay reported that the payment failed: ${description}`
            : "Razorpay reported that the payment was not completed. Please try again.",
          "error"
        );
      });
    }

    showPaymentFeedback(
      "Razorpay checkout is opening. Complete the payment there, then stay on this page while we verify it.",
      "info"
    );
    razorpay.open();
    checkoutOpened = true;
  } catch (error) {
    showPaymentFeedback(getFriendlyConfirmationErrorMessage(error), "error");
  } finally {
    if (!checkoutOpened) {
      state.isLaunchingRazorpay = false;
      refreshRazorpayButton();
    }
  }
}

function launchUpiApp() {
  if (!state.currentOrder) {
    showPaymentFeedback("Please review the order details first so the correct UPI amount is generated.", "error");
    return;
  }

  if (state.timerExpired) {
    showPaymentFeedback("The payment timer expired. Review the order again to generate a fresh UPI amount.", "error");
    return;
  }

  if (state.isSubmittingPayment) {
    showPaymentFeedback("Payment details are already being submitted. Please wait a moment.", "info");
    return;
  }

  const profile = getPaymentDeviceProfile();

  if (profile.key === "desktop") {
    void copyUpiPaymentLink();
    return;
  }

  if (profile.key === "ios") {
    if (state.preferredUpiAppKey && UPI_APP_CONFIG[state.preferredUpiAppKey]) {
      launchNamedUpiApp(state.preferredUpiAppKey);
      return;
    }

    bringQuickPayAppsIntoView();
    showPaymentFeedback(
      "Choose the UPI app you want to use below. On iPhone, tapping the exact app button gives the cleanest payment handoff.",
      "info"
    );
    return;
  }

  pulseUpiAppOptions();

  if (Date.now() < state.upiLaunchCooldownUntil) {
    showPaymentFeedback("The payment app is already opening. Please wait a moment before trying again.", "info");
    return;
  }
  state.upiLaunchCooldownUntil = Date.now() + 2500;

  state.currentOrder.payment.upiLink = buildUpiLink();
  registerExternalPaymentAttempt({
    appKey: "generic-upi",
    appLabel: elements.paymentApp.value.trim() || "Other UPI App",
  });
  syncPaymentAttemptStart(state.externalPaymentAttempt);
  updatePaymentAttemptUi();
  showPaymentFeedback(
    "Your Android phone should now show the installed UPI apps with the exact amount filled in. If nothing opens, use one of the quick-pay app buttons below or scan the QR code.",
    "info"
  );
  openUpiLink(state.currentOrder.payment.upiLink);
}

function launchNamedUpiApp(appKey) {
  if (!state.currentOrder) {
    showPaymentFeedback("Please review the order details first so the correct UPI amount is generated.", "error");
    return;
  }

  if (state.timerExpired) {
    showPaymentFeedback("The payment timer expired. Review the order again to generate a fresh UPI amount.", "error");
    return;
  }

  if (state.isSubmittingPayment) {
    showPaymentFeedback("Payment details are already being submitted. Please wait a moment.", "info");
    return;
  }

  if (!isMobileDevice()) {
    showPaymentFeedback(
      "Open this page on your phone to launch a UPI app directly, or scan the QR code from your desktop screen.",
      "info"
    );
    return;
  }

  if (Date.now() < state.upiLaunchCooldownUntil) {
    showPaymentFeedback("The payment app is already opening. Please wait a moment before trying again.", "info");
    return;
  }
  state.upiLaunchCooldownUntil = Date.now() + 2500;

  const appConfig = UPI_APP_CONFIG[appKey];
  if (!appConfig) {
    launchUpiApp();
    return;
  }

  state.preferredUpiAppKey = appKey;
  updateDeviceAwarePaymentUi();
  pulseUpiAppOptions();
  elements.paymentApp.value = appConfig.label;
  state.currentOrder.payment.upiLink = buildUpiLink();
  registerExternalPaymentAttempt({
    appKey,
    appLabel: appConfig.label,
  });
  syncPaymentAttemptStart(state.externalPaymentAttempt);
  updatePaymentAttemptUi();
  const iPhoneAppHint = isIosDevice() && appConfig.iosScheme
    ? `Opening ${appConfig.label} on iPhone.`
    : isIosDevice()
      ? `Trying ${appConfig.label} on iPhone. If iOS does not open it, try another UPI app button below or use the QR code.`
      : `Opening a standard UPI payment request for better Android compatibility. If your phone asks which app to use, choose ${appConfig.label}.`;
  showPaymentFeedback(
    `${iPhoneAppHint} After payment, switch back here and submit the transaction ID and your UPI ID. If ${appConfig.label} says the amount was not debited, the payment did not go through. Retry with the QR code, another UPI app, or another bank account.`,
    "info"
  );
  openUpiLink(buildPreferredUpiLaunchLink(appKey), state.currentOrder.payment.upiLink);
}

function registerExternalPaymentAttempt({ appKey, appLabel }) {
  const previousAttempt = state.externalPaymentAttempt;
  if (previousAttempt?.attemptId && !["confirmed", "cancelled", "expired"].includes(String(previousAttempt.status || ""))) {
    void postJson("/api/payment-attempts/update", {
      attemptId: previousAttempt.attemptId,
      status: "cancelled",
      appLabel: previousAttempt.appLabel,
      confirmationMessage: "Customer started a newer payment attempt for the same order.",
    }).catch((error) => {
      console.warn("Could not cancel previous payment attempt tracking:", error.message);
    });
  }

  state.externalPaymentAttempt = {
    attemptId: createPaymentAttemptId(),
    appKey: String(appKey || ""),
    appLabel: String(appLabel || "UPI app"),
    status: "initiated",
    leftPage: false,
    returned: false,
    createdAt: new Date().toISOString(),
    launchedAt: Date.now(),
  };

  if (state.currentOrder?.payment) {
    state.currentOrder.payment.attemptId = state.externalPaymentAttempt.attemptId;
    state.currentOrder.payment.customerReportedStatus = "";
    state.currentOrder.payment.failureReason = "";
  }
}

function handlePaymentAppVisibilityChange() {
  const attempt = state.externalPaymentAttempt;
  if (!attempt || state.paymentMethod !== "upi") {
    return;
  }

  if (document.hidden) {
    attempt.leftPage = true;
    if (attempt.status === "initiated" || attempt.status === "launching") {
      void syncPaymentAttemptUpdate("app-opened", {
        appLabel: attempt.appLabel,
        confirmationMessage: "User switched to the external payment app.",
      });
    }
    return;
  }

  if (!attempt.leftPage || attempt.returned || elements.paymentSection.classList.contains("is-hidden")) {
    return;
  }

  attempt.returned = true;
  void syncPaymentAttemptUpdate("returned", {
    appLabel: attempt.appLabel,
    confirmationMessage: "User returned to the browser after opening the payment app.",
  });
  updatePaymentAttemptUi();
  showPaymentFeedback(buildReturnedFromPaymentAppMessage(attempt), "warning");
}

function buildReturnedFromPaymentAppMessage(attempt) {
  if (isGooglePayAttempt(attempt)) {
    return 'Back from Google Pay. Choose what happened below before confirming. If Google Pay said "Your money has not been debited" or "bank limit exceeded", the payment did not go through and you should mark it as failed or retry.';
  }

  return `Back from ${attempt.appLabel || "your UPI app"}. Choose what happened below before confirming. If the app showed that the payment failed or the amount was not debited, mark it as failed and retry with another bank account, another UPI app, or the QR code.`;
}

function isGooglePayAttempt(attempt) {
  return /gpay|google pay/i.test(String(attempt?.appKey || "")) ||
    /google pay/i.test(String(attempt?.appLabel || ""));
}

function handleManualPaymentOutcome(status) {
  const attempt = state.externalPaymentAttempt;
  if (!attempt) {
    return;
  }

  if (status === "success-selected") {
    showPaymentFeedback(
      `Payment marked as successful in ${attempt.appLabel || "your UPI app"}. Enter the exact transaction ID and your UPI ID below to verify the order.`,
      "success"
    );
    void syncPaymentAttemptUpdate(status, {
      appLabel: attempt.appLabel,
      confirmationMessage: "Customer reported that the payment app showed success.",
    });
    updatePaymentAttemptUi();
    elements.transactionId.focus();
    return;
  }

  elements.transactionId.value = "";
  elements.payerUpiId.value = "";

  if (status === "failed-selected") {
    showPaymentFeedback(
      `No money was captured in ${attempt.appLabel || "the UPI app"}. Do not confirm this order yet. Retry with the QR code, another bank account, or another UPI app.`,
      "error"
    );
    void syncPaymentAttemptUpdate(status, {
      appLabel: attempt.appLabel,
      reason: "Customer reported that the UPI app showed a failure or no debit.",
      confirmationMessage: "Customer reported that the payment failed in the UPI app.",
    });
  } else {
    showPaymentFeedback(
      `The payment is still pending in ${attempt.appLabel || "the UPI app"}. Wait for a final success screen and a real transaction ID before confirming this order.`,
      "warning"
    );
    void syncPaymentAttemptUpdate(status, {
      appLabel: attempt.appLabel,
      reason: "Customer reported that the payment is still pending.",
      confirmationMessage: "Customer reported that the payment is still pending in the UPI app.",
    });
  }

  updatePaymentAttemptUi();
}

async function copyUpiId() {
  try {
    await copyTextToClipboard(APP_CONFIG.upiId);
    showToast("UPI ID copied.");
  } catch (error) {
    showToast("Could not copy the UPI ID on this device.", true);
  }
}

async function copyUpiPaymentLink() {
  const upiLink = buildUpiLink();
  if (!upiLink) {
    showPaymentFeedback("The payment link is not ready yet. Review the order first so the amount can be generated.", "error");
    return;
  }

  try {
    await copyTextToClipboard(upiLink);
    showToast("Payment link copied.");
    showPaymentFeedback(
      "Payment link copied. Open it on your phone if needed, or simply scan the QR code with any UPI app.",
      "info"
    );
  } catch (error) {
    showPaymentFeedback(
      "Desktop browsers cannot open mobile UPI apps directly. Scan the QR code with your phone, or copy the UPI ID manually.",
      "warning"
    );
    showToast("Could not copy the payment link on this device.", true);
  }
}

async function copyTextToClipboard(value) {
  if (!navigator.clipboard?.writeText) {
    throw new Error("Clipboard unavailable");
  }

  await navigator.clipboard.writeText(value);
}

async function confirmUpiPayment(event) {
  event.preventDefault();

  if (!state.currentOrder) {
    showPaymentFeedback("Order details are missing. Review the order again before confirming payment.", "error");
    return;
  }

  if (state.timerExpired) {
    showPaymentFeedback("The payment session expired. Review the order again to generate a fresh amount.", "error");
    return;
  }

  const app = elements.paymentApp.value.trim();
  const transactionId = normaliseTransactionId(elements.transactionId.value);
  const payerUpiId = normaliseUpiId(elements.payerUpiId.value);
  const attempt = state.externalPaymentAttempt;

  if (!app) {
    showPaymentFeedback("Select the UPI app used for payment.", "error");
    elements.paymentApp.focus();
    return;
  }

  if (requiresManualOutcomeSelection(attempt)) {
    showPaymentFeedback(
      `Please choose whether the payment in ${attempt?.appLabel || "the UPI app"} succeeded, failed, or is still pending before confirming the order.`,
      "warning"
    );
    return;
  }

  if (!isValidTransactionId(transactionId)) {
    showPaymentFeedback(
      "Enter the exact UPI transaction/reference ID shown by the payment app.",
      "error"
    );
    elements.transactionId.focus();
    return;
  }

  if (!isValidUpiId(payerUpiId)) {
    showPaymentFeedback("Enter a valid UPI ID, for example yourname@okaxis.", "error");
    elements.payerUpiId.focus();
    return;
  }

  elements.transactionId.value = transactionId;
  elements.payerUpiId.value = payerUpiId;

  state.currentOrder.payment = {
    method: "upi",
    app,
    transactionId,
    payerUpiId,
    paidAt: new Date().toISOString(),
    upiLink: buildUpiLink(),
    attemptId: attempt?.attemptId || "",
    customerReportedStatus: attempt?.status || "success-selected",
    failureReason: attempt?.reason || "",
  };

  if (attempt?.attemptId) {
    await syncPaymentAttemptUpdate("confirmation-submitted", {
      appLabel: app,
      transactionId,
      payerUpiId,
      confirmationMessage: "Customer submitted payment details for confirmation.",
    });
  }

  clearPaymentFeedback();
  await submitOrderConfirmation();
}

async function confirmCodOrder() {
  if (!state.currentOrder) {
    showPaymentFeedback("Order details are missing. Review the order again before confirming pickup.", "error");
    return;
  }

  state.currentOrder.payment = {
    method: "cod",
    app: "Cash on Pickup",
    transactionId: "",
    payerUpiId: "",
    paidAt: new Date().toISOString(),
    upiLink: "",
  };

  clearPaymentFeedback();
  await submitOrderConfirmation();
}

async function submitOrderConfirmation() {
  toggleSubmitting(true);

  try {
    const pricing = buildPricingSummary();
    showPaymentFeedback(
      pricing?.convertedToBw
        ? "Preparing the high-contrast B/W PDF, validating the payment details, and generating your receipt."
        : state.paymentMethod === "cod"
          ? "Creating the pickup order and generating the receipt."
          : "Validating the payment details and generating your receipt.",
      "working"
    );
    const payload = await buildConfirmationPayload();
    const response = await fetch("/api/orders/confirm", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const result = await readJsonResponse(response);

    if (!response.ok || !result.success) {
      throw new Error(
        result.error ||
        result.message ||
        (response.status >= 500
          ? "We could not verify the order right now. Please try again in a moment."
          : "Order confirmation failed.")
      );
    }

    handleSuccessfulConfirmation(result);
  } catch (error) {
    showPaymentFeedback(getFriendlyConfirmationErrorMessage(error), "error");
  } finally {
    toggleSubmitting(false);
  }
}

function handleSuccessfulConfirmation(result) {
  document.dispatchEvent(new Event("printu:confirmed"));
  window.clearInterval(state.timerIntervalId);
  elements.timerChip.classList.remove("is-expired");
  elements.upiPanel.classList.add("is-hidden");
  if (elements.codPanel) {
    elements.codPanel.classList.add("is-hidden");
  }
  elements.paymentSuccess.classList.remove("is-hidden");
  if (state.externalPaymentAttempt) {
    state.externalPaymentAttempt.status = "confirmed";
  }
  updatePaymentAttemptUi();
  clearPaymentFeedback();
  setPaymentProgress("receipt");
  updateJourneyStep("done");

  const receipt = result.receipt || {};
  const isCod = receipt.paymentMethod === "Cash on Pickup";
  const isBwOnly = receipt.printMode === "bw-only";
  const hasDeliveryWarnings = Array.isArray(result.warnings) && result.warnings.length > 0;
  elements.successTitle.textContent = isCod
    ? "Order Confirmed for Pickup."
    : hasDeliveryWarnings
      ? "Payment Recorded Successfully."
      : "Payment Completed Successfully.";
  elements.successLead.textContent = isCod
    ? isBwOnly
      ? "Your pickup order is locked in, the receipt is ready, and the print desk has the black-and-white file instructions."
      : "Your pickup order is locked in, the receipt is ready, and the print desk has the customer PDF."
    : hasDeliveryWarnings
      ? "Your receipt is ready. Automatic owner/customer delivery needs a retry, but the order has been safely recorded on the server."
      : isBwOnly
        ? "Your payment is verified, the B/W print-ready file is ready, and the receipt will download automatically."
        : "Your payment is verified, the receipt is ready, and the print desk has received the customer PDF.";

  const bytes = Uint8Array.from(atob(result.invoiceBase64), (char) => char.charCodeAt(0));
  state.invoiceBlob = new Blob([bytes], { type: "application/pdf" });
  state.invoiceFileName = result.invoiceFileName;
  state.lastSuccessResponse = result;

  renderDeliveryStatus(result);
  history.replaceState(null, "", "#paymentSuccess");
  window.requestAnimationFrame(() => {
    scrollToElementWithHeaderOffset(elements.paymentSuccess, { duration: 420, extraOffset: 8 });
    elements.paymentSuccess.focus({ preventScroll: true });
  });
  downloadInvoice();
}

function renderDeliveryStatus(result) {
  const receipt = result.receipt || {};
  const currentOrder = state.currentOrder || {};
  const paymentItemsMarkup = buildReceiptPaymentItems(receipt, result, currentOrder);
  const verificationItems = (result.verification?.checks || [])
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join("");
  const warnings = Array.isArray(result.warnings) && result.warnings.length > 0
    ? `
      <div class="receipt-alert">
        <strong>Attention needed:</strong>
        <ul class="receipt-alert-list">
          ${result.warnings.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
        </ul>
      </div>
    `
    : "";

  elements.deliveryStatus.innerHTML = `
    <div class="receipt-overview">
      <article class="receipt-highlight">
        <span>Total Price</span>
        <strong>${formatCurrency(receipt.totalPrice || result.amount)}</strong>
        <small>${escapeHtml(receipt.paymentStatus || "Payment Successful")}</small>
      </article>
      <article class="receipt-overview-card">
        <span>Order ID</span>
        <strong>${escapeHtml(receipt.orderId || result.orderId)}</strong>
        <small>${escapeHtml(receipt.documentName || currentOrder.document?.fileName || "Document")}</small>
      </article>
      <article class="receipt-overview-card">
        <span>Date & Time</span>
        <strong>${escapeHtml(formatDateTime(receipt.paidAt || new Date().toISOString()))}</strong>
        <small>${escapeHtml(receipt.paymentMethod || "Online Payment")}</small>
      </article>
    </div>

    ${warnings}

    <section class="receipt-section">
      <div class="receipt-section-head">
        <div>
          <p class="receipt-kicker">Payment Slip</p>
          <h4>Verified payment details</h4>
        </div>
        <span class="status-pill">${escapeHtml(receipt.paymentStatus || "Payment Successful")}</span>
      </div>
      <div class="receipt-grid">
        ${paymentItemsMarkup}
      </div>
    </section>

    <section class="receipt-section receipt-section-soft">
      <div class="receipt-section-head">
        <div>
          <p class="receipt-kicker">Delivery</p>
          <h4>Attachments and notifications</h4>
        </div>
      </div>
      <div class="receipt-notifications">
        <div class="receipt-note">
          <strong>Customer invoice:</strong> ${escapeHtml(
            result.emails?.deliveryFailed
              ? `Pending automatic delivery to ${result.emails?.customer || receipt.customerEmail || "the customer inbox"}`
              : `Sent to ${result.emails?.customer || receipt.customerEmail || "NA"}`
          )}
        </div>
        <div class="receipt-note">
          <strong>Owner print file:</strong> ${escapeHtml(
            result.attachments?.originalPdfForwardedToOwner
              ? `${result.attachments.originalPdfFileName} forwarded to ${receipt.ownerEmail || result.emails?.owner || "print desk email"}`
              : result.attachments?.originalPdfStoredOnServer
                ? `${result.attachments?.originalPdfFileName || "Customer PDF"} saved on the server for manual follow-up`
                : "Forwarding status unavailable"
          )}
        </div>
        <div class="receipt-note">
          <strong>Print mode:</strong> ${escapeHtml(
            receipt.printMode === "bw-only"
              ? "Black & White only - all pages converted before sending"
              : receipt.printModeLabel || "Original color mix"
          )}
        </div>
        <div class="receipt-note">
          <strong>Invoice download:</strong> ${escapeHtml(result.invoiceFileName || "Ready")}
        </div>
      </div>
      <div class="receipt-verification">
        <h5>Verification checks</h5>
        <ul class="receipt-checks">
          ${verificationItems || "<li>No verification checks were returned.</li>"}
        </ul>
      </div>
    </section>
  `;
}

function downloadInvoice() {
  if (!state.invoiceBlob) {
    showToast("Invoice is not ready yet.", true);
    return;
  }

  const url = URL.createObjectURL(state.invoiceBlob);
  const link = document.createElement("a");
  link.href = url;
  link.download = state.invoiceFileName || `${state.currentOrder?.orderId || "invoice"}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function toggleSubmitting(isSubmitting) {
  state.isSubmittingPayment = isSubmitting;
  refreshRazorpayButton();
  elements.gpayLaunchButton.disabled = isSubmitting || state.timerExpired;
  elements.phonePeLaunchButton.disabled = isSubmitting || state.timerExpired;
  elements.paytmLaunchButton.disabled = isSubmitting || state.timerExpired;
  elements.bhimLaunchButton.disabled = isSubmitting || state.timerExpired;
  elements.otherUpiLaunchButton.disabled = isSubmitting || state.timerExpired;
  elements.confirmPaymentButton.disabled = isSubmitting || state.timerExpired;
  elements.upiLaunchButton.disabled = isSubmitting || state.timerExpired;
  elements.copyUpiButton.disabled = isSubmitting || state.timerExpired;
  elements.confirmPaymentButton.classList.toggle("is-loading", isSubmitting);
  if (elements.confirmCodButton) {
    elements.confirmCodButton.disabled = isSubmitting;
    elements.confirmCodButton.classList.toggle("is-loading", isSubmitting);
  }

  if (isSubmitting) {
    elements.confirmPaymentButton.innerHTML = '<span class="btn-spinner" aria-hidden="true"></span> Verifying Payment';
    if (elements.confirmCodButton) {
      elements.confirmCodButton.innerHTML = '<span class="btn-spinner" aria-hidden="true"></span> Creating Order';
    }
  } else {
    elements.confirmPaymentButton.innerHTML = '<i class="fas fa-circle-check"></i> Confirm Payment';
    if (elements.confirmCodButton) {
      elements.confirmCodButton.innerHTML = '<i class="fas fa-receipt"></i> Confirm Pickup Order';
    }
  }

  if (!isSubmitting) {
    refreshRazorpayButton();
    updatePaymentAttemptUi();
  }
}

function resetPendingPaymentSession() {
  const attempt = state.externalPaymentAttempt;
  if (attempt?.attemptId && !["confirmed", "cancelled", "expired"].includes(String(attempt.status || ""))) {
    void postJson("/api/payment-attempts/update", {
      attemptId: attempt.attemptId,
      status: "cancelled",
      appLabel: attempt.appLabel,
      confirmationMessage: "Payment session was reset before confirmation.",
    }).catch((error) => {
      console.warn("Could not cancel payment attempt tracking:", error.message);
    });
  }

  window.clearInterval(state.timerIntervalId);
  state.currentOrder = null;
  state.paymentExpiresAt = null;
  state.timerExpired = false;
  state.isSubmittingPayment = false;
  state.isLaunchingRazorpay = false;
  window.clearTimeout(state.upiOptionsPulseTimerId);
  window.clearTimeout(state.upiFallbackTimerId);
  state.externalPaymentAttempt = null;
  state.upiLaunchCooldownUntil = 0;
  setPaymentSessionState(false);
  elements.paymentSection.classList.add("is-hidden");
  elements.paymentSuccess.classList.add("is-hidden");
  elements.deliveryStatus.innerHTML = "";
  elements.qrCode.innerHTML = "";
  if (elements.paymentAttemptActions) {
    elements.paymentAttemptActions.classList.add("is-hidden");
  }
  elements.paymentApp.disabled = false;
  elements.transactionId.disabled = false;
  elements.payerUpiId.disabled = false;
  if (elements.mobileUpiApps) {
    elements.mobileUpiApps.classList.remove("is-emphasized");
  }
  clearPaymentFeedback();
  setPaymentProgress("review");
  refreshRazorpayButton();
}

function clearCompletedOrderArtifacts() {
  state.invoiceBlob = null;
  state.invoiceFileName = "";
  state.lastSuccessResponse = null;
}

function isPendingPaymentSessionVisible() {
  return !elements.paymentSection.classList.contains("is-hidden") &&
    elements.paymentSuccess.classList.contains("is-hidden");
}

function getCopiesValue() {
  const numeric = Number(elements.copies.value);
  const safeCopies = Number.isFinite(numeric) ? Math.max(1, Math.min(100, Math.floor(numeric))) : 1;
  if (String(safeCopies) !== elements.copies.value) {
    elements.copies.value = String(safeCopies);
  }
  return safeCopies;
}

async function buildConfirmationPayload() {
  if (!state.currentOrder) {
    throw new Error("Order details are missing.");
  }

  return {
    ...state.currentOrder,
    upload: await serializeSelectedPdf(),
  };
}

async function serializeSelectedPdf() {
  const file = elements.fileInput.files[0];

  if (!file || !isPdfFile(file)) {
    throw new Error("Please upload the customer PDF again before confirming payment.");
  }

  if (file.size > getMaxForwardablePdfBytes()) {
    throw new Error(`PDF must stay within ${getMaxForwardablePdfMb()} MB for email forwarding.`);
  }

  const summary = buildPricingSummary();
  return {
    fileName: file.name,
    contentType: file.type || "application/pdf",
    size: file.size,
    base64: await readBlobAsBase64(file),
  };
}

async function serializeBlackWhitePdf(file) {
  const processedUpload = await ensureBlackWhitePdfPrepared(file);

  return {
    fileName: processedUpload.fileName,
    contentType: "application/pdf",
    size: processedUpload.blob.size,
    base64: await readBlobAsBase64(processedUpload.blob),
  };
}

function readBlobAsBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const result = String(reader.result || "");
      const commaIndex = result.indexOf(",");
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };

    reader.onerror = () => reject(new Error("The uploaded PDF could not be prepared for email delivery."));
    reader.readAsDataURL(blob);
  });
}

function getUploadKey(file) {
  return file ? `${file.name}:${file.size}:${file.lastModified}` : "";
}

function clearProcessedBwCache() {
  state.processedBwUpload = null;
  state.processedBwPromise = null;
}

function updateBlackWhiteModeUi(summary = buildPricingSummary()) {
  if (state.isAnalyzingPdf) {
    elements.bwModeToggle.disabled = true;
    elements.bwModeToggle.checked = state.forceBlackWhite;
    elements.bwModeStatus.textContent = "Analyzing PDF";
    elements.bwModeHint.textContent =
      "We are scanning the PDF first so the black-and-white savings can be calculated accurately.";
    elements.bwSavingsBanner.classList.add("is-hidden");
    return;
  }

  const hasAnalysis = Boolean(summary && state.pdfAnalysis);
  const hasColorPages = Boolean(summary?.originalColorPages > 0);
  const exportUnavailable = hasAnalysis && hasColorPages && !hasBlackWhiteConversionTools();

  if (exportUnavailable && state.forceBlackWhite) {
    state.forceBlackWhite = false;
    clearProcessedBwCache();
    summary = buildPricingSummary();
  }

  elements.bwModeToggle.disabled = !hasAnalysis || exportUnavailable;
  elements.bwModeToggle.checked = state.forceBlackWhite;

  if (!hasAnalysis) {
    elements.bwModeStatus.textContent = "Upload PDF first";
    elements.bwModeHint.textContent =
      "Upload a PDF to compare the standard color mix with the cheaper B/W-only printing option.";
    elements.bwSavingsBanner.classList.add("is-hidden");
    return;
  }

  if (exportUnavailable) {
    elements.bwModeStatus.textContent = "Unavailable right now";
    elements.bwModeHint.textContent =
      "Black-and-white PDF export is temporarily unavailable, so this order will continue with the original color mix.";
    elements.bwSavingsBanner.classList.add("is-hidden");
    return;
  }

  if (!hasColorPages) {
    elements.bwModeStatus.textContent = state.forceBlackWhite ? "Already B/W" : "Already low cost";
    elements.bwModeHint.textContent =
      "This PDF already appears to be black and white, so the B/W mode keeps the same lower pricing.";
    elements.bwSavingsBanner.classList.add("is-hidden");
    return;
  }

  if (state.forceBlackWhite) {
    elements.bwModeStatus.textContent = "On - cheaper price";
    elements.bwModeHint.textContent =
      `All ${summary.totalPages} pages will be converted into a high-contrast black-and-white print-ready PDF on confirmation.`;
    elements.bwSavingsTitle.textContent = `B/W mode saves ${formatCurrency(summary.savingsPerCopy * summary.copies)} on this order`;
    elements.bwSavingsText.textContent =
      "Color charges are removed, and the confirmed order will be exported as a crisp high-contrast black-and-white PDF.";
    elements.bwSavingsBanner.classList.remove("is-hidden");
    elements.bwSavingsBanner.classList.add("is-active");
    return;
  }

  elements.bwModeStatus.textContent = `Off - save ${formatCurrency(summary.originalColorPages * Math.max(APP_CONFIG.pricing.color - APP_CONFIG.pricing.bw, 0))} /copy`;
  elements.bwModeHint.textContent =
    `Keep the original color pages, or switch to B/W-only mode to save ${formatCurrency(summary.originalColorPages * Math.max(APP_CONFIG.pricing.color - APP_CONFIG.pricing.bw, 0))} per copy.`;
  elements.bwSavingsTitle.textContent = "Cheaper B/W option available";
  elements.bwSavingsText.textContent =
    `Turn this on to convert all pages into black and white and save ${formatCurrency(summary.savingsPerCopy || summary.originalColorPages * Math.max(APP_CONFIG.pricing.color - APP_CONFIG.pricing.bw, 0))} per copy.`;
  elements.bwSavingsBanner.classList.remove("is-hidden");
  elements.bwSavingsBanner.classList.remove("is-active");
}

async function warmBlackWhitePdfCache(file) {
  try {
    await ensureBlackWhitePdfPrepared(file);
  } catch {
    // Keep this silent here and surface the error only if the user actually confirms the order.
  }
}

async function ensureBlackWhitePdfPrepared(file) {
  const key = getUploadKey(file);

  if (state.processedBwUpload?.key === key) {
    return state.processedBwUpload;
  }

  if (state.processedBwPromise) {
    return state.processedBwPromise;
  }

  const promise = createBlackWhitePdfUpload(file)
    .then((processedUpload) => {
      const currentFile = elements.fileInput.files[0];
      if (getUploadKey(currentFile) === key) {
        state.processedBwUpload = processedUpload;
      }
      return processedUpload;
    })
    .finally(() => {
      if (state.processedBwPromise === promise) {
        state.processedBwPromise = null;
      }
      updateBlackWhiteModeUi();
    });

  state.processedBwPromise = promise;
  updateBlackWhiteModeUi();
  return promise;
}

async function createBlackWhitePdfUpload(file) {
  await Promise.all([loadPdfTools(), loadCheckoutScript("/vendor/jspdf.js")]);
  const jsPdfCtor = window.jspdf?.jsPDF;
  if (!jsPdfCtor || !window.pdfjsLib) {
    throw new Error("Black-and-white PDF export is temporarily unavailable. Continue with the original PDF and try again later.");
  }

  const sourceBytes = new Uint8Array(await file.arrayBuffer());
  const sourcePdf = await window.pdfjsLib.getDocument({ isEvalSupported: false, data: sourceBytes }).promise;
  const variants = sourcePdf.numPages > 12
    ? [
        { scale: 1.05, quality: 0.72, compression: "FAST" },
        { scale: 0.92, quality: 0.58, compression: "FAST" },
      ]
    : [
        { scale: 1.2, quality: 0.8, compression: "MEDIUM" },
        { scale: 1.05, quality: 0.68, compression: "FAST" },
      ];

  let bestBlob = null;

  for (const variant of variants) {
    const blob = await renderPdfAsBlackWhiteBlob(sourcePdf, jsPdfCtor, variant);
    bestBlob = blob;
    if (blob.size <= getMaxForwardablePdfBytes()) {
      return {
        key: getUploadKey(file),
        fileName: buildProcessedPdfFileName(file.name),
        blob,
      };
    }
  }

  throw new Error(
    `The black and white print-ready PDF is still above ${getMaxForwardablePdfMb()} MB. Please upload a smaller PDF or keep the original file.`
  );
}

async function renderPdfAsBlackWhiteBlob(sourcePdf, jsPdfCtor, variant) {
  let pdfDoc = null;

  for (let pageNumber = 1; pageNumber <= sourcePdf.numPages; pageNumber += 1) {
    const page = await sourcePdf.getPage(pageNumber);
    const baseViewport = page.getViewport({ scale: 1 });
    const renderViewport = page.getViewport({ scale: variant.scale });
    const orientation = baseViewport.width > baseViewport.height ? "landscape" : "portrait";

    if (!pdfDoc) {
      pdfDoc = new jsPdfCtor({
        orientation,
        unit: "pt",
        format: [baseViewport.width, baseViewport.height],
        compress: true,
      });
    } else {
      pdfDoc.addPage([baseViewport.width, baseViewport.height], orientation);
    }

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { willReadFrequently: true });
    canvas.width = Math.max(1, Math.floor(renderViewport.width));
    canvas.height = Math.max(1, Math.floor(renderViewport.height));
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvasContext: context,
      viewport: renderViewport,
    }).promise;

    applyGrayscaleToCanvas(context, canvas.width, canvas.height);
    const imageData = canvas.toDataURL("image/jpeg", variant.quality);
    pdfDoc.addImage(
      imageData,
      "JPEG",
      0,
      0,
      baseViewport.width,
      baseViewport.height,
      undefined,
      variant.compression
    );

    canvas.width = 0;
    canvas.height = 0;
  }

  return pdfDoc.output("blob");
}

function applyGrayscaleToCanvas(context, width, height) {
  const imageData = context.getImageData(0, 0, width, height);
  const { data } = imageData;

  for (let index = 0; index < data.length; index += 4) {
    const gray = Math.round(data[index] * 0.299 + data[index + 1] * 0.587 + data[index + 2] * 0.114);
    data[index] = gray;
    data[index + 1] = gray;
    data[index + 2] = gray;
  }

  context.putImageData(imageData, 0, 0);
}

function buildProcessedPdfFileName(fileName) {
  const baseName = String(fileName || "document").replace(/\.pdf$/i, "");
  return `${baseName}-bw.pdf`;
}

function yieldToBrowser() {
  return new Promise((resolve) => window.setTimeout(resolve, 0));
}

function isPdfFile(file) {
  return file && (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf"));
}

function getMaxForwardablePdfMb() {
  return Number(APP_CONFIG.maxForwardablePdfMb || 18);
}

function getMaxForwardablePdfBytes() {
  return getMaxForwardablePdfMb() * 1024 * 1024;
}

function getServiceChargeConfig() {
  const config = APP_CONFIG.serviceCharge || {};
  return {
    enabled: Boolean(config.enabled),
    fixed: Math.max(0, Number(config.fixed || 0)),
    minimumOrder: Math.max(0, Number(config.minimumOrder || 0)),
  };
}

function normaliseTransactionId(value) {
  return String(value || "").replace(/\s+/g, "").toUpperCase();
}

function normaliseUpiId(value) {
  return String(value || "").replace(/\s+/g, "").toLowerCase();
}

function isValidTransactionId(value) {
  return /^[A-Z0-9._-]{8,40}$/.test(value);
}

function isValidUpiId(value) {
  return /^[a-z0-9._-]{2,}@[a-z][a-z0-9.-]{1,}$/i.test(value);
}

function createOrderId() {
  const now = new Date();
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
    String(now.getHours()).padStart(2, "0"),
    String(now.getMinutes()).padStart(2, "0"),
    String(now.getSeconds()).padStart(2, "0"),
  ].join("");
  const random = Math.floor(Math.random() * 900 + 100);
  return `RP${stamp}${random}`;
}

function normalisePhone(phone) {
  return String(phone || "").replace(/\s+/g, "");
}

function formatCurrency(amount) {
  return `Rs ${Number(amount || 0).toFixed(2).replace(/\.00$/, "")}`;
}

function formatDateTime(value) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    hour12: true,
  }).format(new Date(value));
}

function getOrderPrintModeLabel(order) {
  return order.document?.printModeLabel ||
    (order.document?.printMode === "bw-only"
      ? "Black & White only"
      : order.document?.colorPages > 0
        ? "Original color mix"
        : "Black & White");
}

function renderReceiptItem(label, value) {
  return `
    <article class="receipt-item">
      <span>${escapeHtml(label)}</span>
      <strong>${escapeHtml(value)}</strong>
    </article>
  `;
}

function buildReceiptCostItems(receipt, result, currentOrder) {
  const document = currentOrder.document || {};
  const printSubtotal = Number(receipt.printSubtotal || document.printSubtotal || result.amount || 0);
  const serviceCharge = Number(receipt.serviceCharge || document.serviceCharge || 0);
  const minimumChargeAdjustment = Number(receipt.minimumChargeAdjustment || document.minimumChargeAdjustment || 0);
  const items = [
    renderReceiptItem("Printing Subtotal", formatCurrency(printSubtotal)),
  ];

  if (serviceCharge > 0) {
    items.push(renderReceiptItem("Service Charge", formatCurrency(serviceCharge)));
  }

  if (minimumChargeAdjustment > 0) {
    items.push(renderReceiptItem("Minimum Order Top-up", formatCurrency(minimumChargeAdjustment)));
  }

  return items.join("");
}

function buildReceiptPaymentItems(receipt, result, currentOrder) {
  if (receipt.paymentMethod === "Cash on Pickup") {
    return [
      renderReceiptItem("Customer Name", receipt.customerName || currentOrder.customer?.name || "NA"),
      renderReceiptItem("Email ID", receipt.customerEmail || currentOrder.customer?.email || "NA"),
      renderReceiptItem("Payment Mode", "Cash on Pickup"),
      renderReceiptItem("Payment Status", receipt.paymentStatus || "Payment Pending - Cash on Pickup"),
      renderReceiptItem("Number of Copies", String(receipt.copies || currentOrder.document?.copies || "0")),
      renderReceiptItem("Color Pages Count", String(receipt.colorPages || currentOrder.document?.colorPages || "0")),
      renderReceiptItem("Black & White Pages Count", String(receipt.bwPages || currentOrder.document?.bwPages || "0")),
      renderReceiptItem("Total Price", formatCurrency(receipt.totalPrice || result.amount)),
      renderReceiptItem("Date & Time", formatDateTime(receipt.paidAt || new Date().toISOString())),
    ].join("") + buildReceiptCostItems(receipt, result, currentOrder);
  }

  if (receipt.gatewayProvider === "Razorpay" || /razorpay/i.test(receipt.paymentMethod || "")) {
    return [
      renderReceiptItem("Customer Name", receipt.customerName || currentOrder.customer?.name || "NA"),
      renderReceiptItem("Email ID", receipt.customerEmail || currentOrder.customer?.email || "NA"),
      renderReceiptItem(
        "Razorpay Payment ID",
        receipt.gatewayPaymentId || receipt.transactionId || result.verification?.gatewayPaymentId || "NA"
      ),
      renderReceiptItem(
        "Razorpay Order ID",
        receipt.gatewayOrderId || result.verification?.gatewayOrderId || "NA"
      ),
      renderReceiptItem("Payment Method", receipt.gatewayMethod || "Online Payment"),
      renderReceiptItem("Number of Copies", String(receipt.copies || currentOrder.document?.copies || "0")),
      renderReceiptItem("Color Pages Count", String(receipt.colorPages || currentOrder.document?.colorPages || "0")),
      renderReceiptItem("Black & White Pages Count", String(receipt.bwPages || currentOrder.document?.bwPages || "0")),
      renderReceiptItem("Total Price", formatCurrency(receipt.totalPrice || result.amount)),
      renderReceiptItem("Payment Status", receipt.paymentStatus || "Payment Successful"),
      renderReceiptItem("Date & Time", formatDateTime(receipt.paidAt || new Date().toISOString())),
    ].join("") + buildReceiptCostItems(receipt, result, currentOrder);
  }

  return [
    renderReceiptItem("Customer Name", receipt.customerName || currentOrder.customer?.name || "NA"),
    renderReceiptItem("Email ID", receipt.customerEmail || currentOrder.customer?.email || "NA"),
    renderReceiptItem("UPI ID", receipt.payerUpiId || result.verification?.payerUpiId || "NA"),
    renderReceiptItem("Transaction ID", receipt.transactionId || result.verification?.transactionId || "NA"),
    renderReceiptItem("Number of Copies", String(receipt.copies || currentOrder.document?.copies || "0")),
    renderReceiptItem("Color Pages Count", String(receipt.colorPages || currentOrder.document?.colorPages || "0")),
    renderReceiptItem("Black & White Pages Count", String(receipt.bwPages || currentOrder.document?.bwPages || "0")),
    renderReceiptItem("Total Price", formatCurrency(receipt.totalPrice || result.amount)),
    renderReceiptItem("Payment Status", receipt.paymentStatus || "Payment Successful"),
    renderReceiptItem("Date & Time", formatDateTime(receipt.paidAt || new Date().toISOString())),
  ].join("") + buildReceiptCostItems(receipt, result, currentOrder);
}

function getFriendlyPdfAnalysisErrorMessage(error) {
  const message = String(error?.message || "").trim();
  if (!message) {
    return "The PDF could not be analyzed. Please try another file.";
  }
  if (/spawn eperm|python|local server/i.test(message)) {
    return "PDF analysis could not start on the local server. Restart the app server and try the PDF again.";
  }
  if (/tools are still loading|pdfjs|worker/i.test(message)) {
    return "PDF tools are still loading. Please wait a moment and select the file again.";
  }
  if (/password/i.test(message)) {
    return "This PDF is password protected. Please upload an unlocked PDF for pricing.";
  }
  return "The PDF could not be analyzed. Please try another file or a cleaner PDF export.";
}

async function readJsonResponse(response) {
  const raw = await response.text();
  if (!raw) {
    return {};
  }

  try {
    return JSON.parse(raw);
  } catch {
    return {
      success: response.ok,
      message: raw,
    };
  }
}

function getFriendlyConfirmationErrorMessage(error) {
  const message = String(error?.message || "").trim();
  if (!message) {
    return "Could not confirm the order right now.";
  }
  if (/failed to fetch|networkerror/i.test(message)) {
    return "Could not reach the confirmation service. Please check the connection and try again.";
  }
  if (/unexpected token|json/i.test(message)) {
    return "The confirmation response could not be read. Please try again.";
  }
  return message;
}

function showDefaultPaymentFeedback() {
  if (!elements.paymentFeedback) {
    return;
  }

  if (elements.paymentSection.classList.contains("is-hidden")) {
    return;
  }

  if (state.timerExpired) {
    showPaymentFeedback(
      "Payment session expired. Review the order again to generate a fresh amount and QR code.",
      "error"
    );
    return;
  }

  if (!isRazorpayReady()) {
    showPaymentFeedback(
      "Razorpay is not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET on the server before accepting online payments.",
      "error"
    );
    return;
  }

  showPaymentFeedback(
    "Tap Pay Securely with Razorpay to open checkout. Customers can choose UPI, cards, netbanking, or wallets there, and Rahul Prints will generate the receipt only after the payment is verified on the server.",
    "info"
  );
}

function showPaymentFeedback(message, variant = "info") {
  if (!elements.paymentFeedback) {
    return;
  }

  const iconByVariant = {
    info: "fa-circle-info",
    warning: "fa-triangle-exclamation",
    working: "fa-spinner fa-spin",
    error: "fa-circle-exclamation",
    success: "fa-circle-check",
  };

  elements.paymentFeedback.innerHTML = `
    <i class="fas ${iconByVariant[variant] || iconByVariant.info}" aria-hidden="true"></i>
    <span>${escapeHtml(message)}</span>
  `;
  elements.paymentFeedback.className = `payment-feedback is-${variant}`;
}

function clearPaymentFeedback() {
  if (!elements.paymentFeedback) {
    return;
  }

  elements.paymentFeedback.textContent = "";
  elements.paymentFeedback.className = "payment-feedback is-hidden";
}

function handleTransactionIdInput() {
  elements.transactionId.value = normaliseTransactionId(elements.transactionId.value);
  showDefaultPaymentFeedback();
}

function handlePayerUpiIdInput() {
  elements.payerUpiId.value = normaliseUpiId(elements.payerUpiId.value);
  showDefaultPaymentFeedback();
}

function startFreshOrder() {
  elements.uploadForm.reset();
  elements.fileInput.value = "";
  elements.fileName.textContent = "No PDF selected yet.";
  state.previewPdf = null;
  updateUploadExperience();
  updateJourneyStep("upload");
  state.pdfAnalysis = null;
  state.forceBlackWhite = false;
  state.paymentMethod = "upi";
  clearProcessedBwCache();
  clearCompletedOrderArtifacts();
  resetPendingPaymentSession();
  refreshPricingPreview();
  history.replaceState(null, "", "#uploadForm");
  scrollToElementWithHeaderOffset(elements.uploadForm, {
    duration: 360,
  });
}

function showToast(message, isError = false) {
  if (isError) document.dispatchEvent(new Event("printu:error"));
  elements.toast.innerHTML = `<span class="toast-icon"><i data-lucide="${isError ? "circle-x" : "circle-check"}"></i></span><span class="toast-message">${escapeHtml(message)}</span>`;
  elements.toast.classList.toggle("is-error", isError);
  elements.toast.classList.add("is-visible");
  if (window.lucide) window.lucide.createIcons();
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => {
    elements.toast.classList.remove("is-visible");
  }, 3600);
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
