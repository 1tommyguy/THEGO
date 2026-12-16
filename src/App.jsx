import React, { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import {
  AlertTriangle,
  ArrowLeft,
  Bike,
  Car,
  CheckCircle2,
  Clock,
  Crosshair,
  FileText,
  History,
  Image as ImageIcon,
  Lock,
  LogOut,
  MapPin,
  MessageSquare,
  Package,
  Phone,
  Plus,
  RotateCcw,
  Route,
  Search,
  Shield,
  Sliders,
  Star,
  Truck,
  User,
  Volume2,
  VolumeX,
  XCircle,
} from "lucide-react";

const VASI_LOGO_URL = ""; // Paste your VASI logo image URL here later when ready

const INITIAL_SETTINGS = {
  minPrice: 2500,
  commissionRate: 15, // Percent; applied to new jobs only, hidden from customers & riders
  confirmationHours: 24,
  disputeTargetHours: 24,
  prohibitedGoods: [
    "Passengers or people",
    "Illegal drugs or narcotics",
    "Explosives, weapons, or ammunition",
    "Flammable liquids or hazardous chemicals",
    "Stolen goods or counterfeit currency",
  ],
};

const INITIAL_RIDER = {
  id: "rider-1",
  fullName: "",
  phone: "",
  vehicleType: "bike", // "bike" | "car" | "van"
  plateNumber: "",
  idType: "NIN Slip / Driver License",
  idName: "",
  bankName: "",
  accountNumber: "",
  accountName: "",
  approved: true,
  suspended: false,
  online: true,
  shareLocation: true,
  rating: 4.9,
  completedCount: 14,
  netEarnings: 42500,
  awaitingRelease: 0,
  currentCoords: { lat: 6.5244, lng: 3.3792 },
};

const INITIAL_REQUESTS = [
  {
    id: "REQ-1001",
    status: "open", // open | assigned | picked_up_awaiting_payment | in_transit | delivered_awaiting_confirmation | completed | cancelled | disputed
    pickupAddress: "Main Market North Gate, Entrance A",
    pickupCoords: { lat: 6.535, lng: 3.365 },
    dropoffAddress: "Home Residence, Block 4, Phase 2",
    dropoffCoords: { lat: 6.495, lng: 3.415 },
    goodsDescription: "2 cartons of dried foodstuffs & household items",
    recipientPhone: "",
    goodsPhoto: "",
    pickupPhoto: "",
    vehicleType: "bike",
    price: 3000,
    createdAt: Date.now() - 6 * 60 * 1000,
    slowMatchSimulated: false,
    assignedRiderId: null,
    arrivalAtPickupAt: null,
    deliveryCode: "4829",
    deliveryCodeVerified: false,
    disputed: false,
    paymentStatus: "unpaid", // unpaid | held | released | refunded | split
    commissionRateSnapshot: 15,
    rating: null,
    messages: [],
    statusEvents: [
      { status: "open", label: "Request posted", at: new Date().toLocaleTimeString() },
    ],
  },
  {
    id: "REQ-1002",
    status: "open",
    pickupAddress: "Old Apartment Flat 3B, Quiet Street",
    pickupCoords: { lat: 6.512, lng: 3.352 },
    dropoffAddress: "New House, Green Estate",
    dropoffCoords: { lat: 6.468, lng: 3.442 },
    goodsDescription: "Packing out: 5 moving boxes, folded mattress & kitchenware",
    recipientPhone: "08000000000",
    goodsPhoto: "",
    pickupPhoto: "",
    vehicleType: "van",
    price: 9500,
    createdAt: Date.now() - 2 * 60 * 1000,
    slowMatchSimulated: false,
    assignedRiderId: null,
    arrivalAtPickupAt: null,
    deliveryCode: "7315",
    deliveryCodeVerified: false,
    disputed: false,
    paymentStatus: "unpaid",
    commissionRateSnapshot: 15,
    rating: null,
    messages: [],
    statusEvents: [
      { status: "open", label: "Request posted", at: new Date().toLocaleTimeString() },
    ],
  },
];

function formatNaira(amount) {
  return `₦${Number(amount || 0).toLocaleString("en-NG")}`;
}

function haversineKm(a, b) {
  if (!a || !b) return 0;
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s1 =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(s1), Math.sqrt(1 - s1));
}

function playAlertChime(enabled) {
  if (!enabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(740, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1046, ctx.currentTime + 0.16);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.26);
  } catch {
    // Ignore audio context restrictions
  }
}

function VehicleGlyph({ type, className = "w-5 h-5" }) {
  if (type === "car") return <Car className={className} />;
  if (type === "van") return <Truck className={className} />;
  return <Bike className={className} />;
}

function SplashScreen({ onContinue }) {
  const [replayKey, setReplayKey] = useState(0);

  return (
    <div
      key={replayKey}
      className="min-h-screen w-full bg-[#050806] text-white flex flex-col justify-between p-6 overflow-hidden relative"
    >
      <div className="flex items-center justify-between text-xs text-emerald-300/70 z-10">
        <span className="tracking-widest uppercase font-semibold">Goods Only Marketplace</span>
        <button
          type="button"
          onClick={() => setReplayKey((k) => k + 1)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/15 text-emerald-200 transition"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Replay
        </button>
      </div>

      <div className="relative flex-1 flex items-center justify-center my-6">
        {/* Green Bike sweep */}
        <div className="animate-sweep-bike absolute inset-x-0 flex flex-col items-center pointer-events-none">
          <div className="w-24 h-24 rounded-3xl bg-[#2e7d46]/25 border border-[#2e7d46] flex items-center justify-center shadow-[0_0_45px_rgba(46,125,70,0.65)]">
            <Bike className="w-12 h-12 text-[#4ade80]" />
          </div>
          <span className="mt-2 text-xs font-semibold tracking-widest uppercase text-[#4ade80]">
            Bike
          </span>
        </div>

        {/* Green Car sweep */}
        <div className="animate-sweep-car absolute inset-x-0 flex flex-col items-center pointer-events-none opacity-0">
          <div className="w-24 h-24 rounded-3xl bg-[#2e7d46]/25 border border-[#2e7d46] flex items-center justify-center shadow-[0_0_45px_rgba(46,125,70,0.65)]">
            <Car className="w-12 h-12 text-[#4ade80]" />
          </div>
          <span className="mt-2 text-xs font-semibold tracking-widest uppercase text-[#4ade80]">
            Car
          </span>
        </div>

        {/* Green Van sweep */}
        <div className="animate-sweep-van absolute inset-x-0 flex flex-col items-center pointer-events-none opacity-0">
          <div className="w-24 h-24 rounded-3xl bg-[#2e7d46]/25 border border-[#2e7d46] flex items-center justify-center shadow-[0_0_45px_rgba(46,125,70,0.65)]">
            <Truck className="w-12 h-12 text-[#4ade80]" />
          </div>
          <span className="mt-2 text-xs font-semibold tracking-widest uppercase text-[#4ade80]">
            Van
          </span>
        </div>

        {/* THEGO Logo reveal */}
        <div className="animate-logo-reveal flex flex-col items-center text-center z-10">
          <div className="text-5xl font-black italic tracking-tight select-none">
            <span className="text-white">THE</span>
            <span className="text-[#2e7d46]">GO</span>
          </div>
          <p className="mt-2 text-sm text-emerald-100/80 font-medium">
            From Arrival to Doorstep
          </p>
        </div>
      </div>

      <div className="space-y-3 z-10">
        <button
          type="button"
          onClick={onContinue}
          className="w-full py-3.5 px-5 rounded-2xl bg-[#2e7d46] hover:bg-[#1f5f34] active:scale-[0.99] text-white font-semibold text-base transition cursor-pointer"
        >
          Continue to Sign up / Log in
        </button>
      </div>
    </div>
  );
}

function VasiBrandMark({ logoUrl = VASI_LOGO_URL }) {
  return (
    <div className="pt-4 mt-4 border-t border-[#e4e7e4] flex flex-col items-center justify-center gap-1.5 text-center">
      {logoUrl ? (
        <img
          src={logoUrl}
          alt="VASI"
          className="h-6 w-auto object-contain"
        />
      ) : (
        <span className="text-[11px] font-bold tracking-[0.2em] uppercase text-[#667085]">
          POWERED BY VASI
        </span>
      )}
    </div>
  );
}

function LeafletRouteMap({
  pickupCoords,
  dropoffCoords,
  riderCoords,
  pinTarget,
  onMapClick,
  heightClass = "h-60",
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layersRef = useRef({ pickup: null, dropoff: null, rider: null, line: null });

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;
    const initialCenter = pickupCoords
      ? [pickupCoords.lat, pickupCoords.lng]
      : [6.5244, 3.3792];
    const map = L.map(mapContainerRef.current, {
      zoomControl: true,
      attributionControl: true,
    }).setView(initialCenter, 12);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
      maxZoom: 19,
    }).addTo(map);

    map.on("click", (e) => {
      if (onMapClick) {
        onMapClick({ lat: Number(e.latlng.lat.toFixed(6)), lng: Number(e.latlng.lng.toFixed(6)) });
      }
    });

    mapInstanceRef.current = map;
    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (layersRef.current.pickup) map.removeLayer(layersRef.current.pickup);
    if (layersRef.current.dropoff) map.removeLayer(layersRef.current.dropoff);
    if (layersRef.current.rider) map.removeLayer(layersRef.current.rider);
    if (layersRef.current.line) map.removeLayer(layersRef.current.line);

    const points = [];

    if (pickupCoords) {
      layersRef.current.pickup = L.circleMarker([pickupCoords.lat, pickupCoords.lng], {
        radius: 9,
        color: "#1f5f34",
        weight: 3,
        fillColor: "#2e7d46",
        fillOpacity: 0.9,
      })
        .bindPopup("Pickup point")
        .addTo(map);
      points.push([pickupCoords.lat, pickupCoords.lng]);
    }

    if (dropoffCoords) {
      layersRef.current.dropoff = L.circleMarker([dropoffCoords.lat, dropoffCoords.lng], {
        radius: 9,
        color: "#991b1b",
        weight: 3,
        fillColor: "#ef4444",
        fillOpacity: 0.9,
      })
        .bindPopup("Drop-off point")
        .addTo(map);
      points.push([dropoffCoords.lat, dropoffCoords.lng]);
    }

    if (riderCoords) {
      layersRef.current.rider = L.circleMarker([riderCoords.lat, riderCoords.lng], {
        radius: 8,
        color: "#0f172a",
        weight: 2.5,
        fillColor: "#22c55e",
        fillOpacity: 1,
      })
        .bindPopup("Rider location")
        .addTo(map);
      points.push([riderCoords.lat, riderCoords.lng]);
    }

    if (pickupCoords && dropoffCoords) {
      layersRef.current.line = L.polyline(
        [
          [pickupCoords.lat, pickupCoords.lng],
          [dropoffCoords.lat, dropoffCoords.lng],
        ],
        {
          color: "#2e7d46",
          weight: 4,
          dashArray: "6, 6",
        }
      ).addTo(map);
    }

    if (points.length >= 2) {
      map.fitBounds(points, { padding: [28, 28], maxZoom: 15 });
    } else if (points.length === 1) {
      map.setView(points[0], 13);
    }
  }, [pickupCoords, dropoffCoords, riderCoords]);

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-[#e4e7e4]`}>
      <div ref={mapContainerRef} className="w-full h-full z-0" />
      {pinTarget && (
        <div className="absolute bottom-2 left-2 z-[400] bg-[#0f1a13]/85 text-white text-[11px] font-medium px-2.5 py-1 rounded-full pointer-events-none">
          Tap map to set {pinTarget === "pickup" ? "Pickup" : "Drop-off"} pin
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [screen, setScreen] = useState("splash"); // splash | auth | app
  const [role, setRole] = useState("customer"); // customer | rider | admin
  const [authMode, setAuthMode] = useState("signup"); // signup | login
  const [authForm, setAuthForm] = useState({
    name: "",
    phone: "",
    email: "",
    password: "",
  });

  const [settings, setSettings] = useState(INITIAL_SETTINGS);
  const [requests, setRequests] = useState(INITIAL_REQUESTS);
  const [offers, setOffers] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [auditLog, setAuditLog] = useState([]);
  const [notifications, setNotifications] = useState([]);

  // Customer state
  const [customerTab, setCustomerTab] = useState("send"); // send | active | history | profile
  const [pinTarget, setPinTarget] = useState("pickup"); // pickup | dropoff
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [form, setForm] = useState({
    pickupAddress: "",
    pickupCoords: { lat: 6.5244, lng: 3.3792 },
    dropoffAddress: "",
    dropoffCoords: { lat: 6.498, lng: 3.402 },
    goodsDescription: "",
    recipientPhone: "",
    goodsPhoto: "",
    vehicleType: "bike",
    price: "",
    prohibitedAck: false,
  });
  const [priceEditValue, setPriceEditValue] = useState("");
  const [counterInputByReq, setCounterInputByReq] = useState({});
  const [chatDraft, setChatDraft] = useState("");
  const [ratingStar, setRatingStar] = useState(5);
  const [deliveryCodeInput, setDeliveryCodeInput] = useState("");
  const [disputeText, setDisputeText] = useState("");
  const [disputePhotos, setDisputePhotos] = useState([]);
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [newSavedAddr, setNewSavedAddr] = useState({ label: "", address: "" });
  const [passwordForm, setPasswordForm] = useState({ current: "", next: "", msg: "" });
  const [nowTick, setNowTick] = useState(Date.now());

  // Rider state
  const [riderTab, setRiderTab] = useState("requests"); // requests | job | history | profile
  const [rider, setRider] = useState(INITIAL_RIDER);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [raceBanner, setRaceBanner] = useState("");
  const [pickupPhotoDraft, setPickupPhotoDraft] = useState("");
  const [bankReauthPass, setBankReauthPass] = useState("");
  const [bankEditDraft, setBankEditDraft] = useState({
    bankName: "",
    accountNumber: "",
    accountName: "",
  });
  const [bankNotice, setBankNotice] = useState("");

  // Admin state
  const [adminTab, setAdminTab] = useState("overview"); // overview | riders | deliveries | disputes | settings
  const [riderReviewNote, setRiderReviewNote] = useState("");
  const [disputeReasonById, setDisputeReasonById] = useState({});

  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  function addAudit(actor, action, detail) {
    setAuditLog((prev) => [
      {
        id: `AUD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        actor,
        action,
        detail,
        at: new Date().toLocaleTimeString(),
      },
      ...prev,
    ]);
  }

  function pushNotification(targetRole, title, body) {
    setNotifications((prev) => [
      {
        id: `N-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        targetRole,
        title,
        body,
        at: new Date().toLocaleTimeString(),
      },
      ...prev.slice(0, 19),
    ]);
  }

  function updateRequest(reqId, updater) {
    setRequests((prev) =>
      prev.map((r) => {
        if (r.id !== reqId) return r;
        return typeof updater === "function" ? updater(r) : { ...r, ...updater };
      })
    );
  }

  async function handleAddressSearch(query) {
    setSearchQuery(query);
    if (!query || query.trim().length < 3) {
      setSearchResults([]);
      return;
    }
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=4&q=${encodeURIComponent(query)}`
      );
      const data = await res.json();
      setSearchResults(Array.isArray(data) ? data : []);
    } catch {
      setSearchResults([]);
    }
  }

  function applySearchResult(item) {
    const coords = {
      lat: Number(Number(item.lat).toFixed(6)),
      lng: Number(Number(item.lon).toFixed(6)),
    };
    const label = item.display_name;
    if (pinTarget === "pickup") {
      setForm((f) => ({ ...f, pickupAddress: label, pickupCoords: coords }));
    } else {
      setForm((f) => ({ ...f, dropoffAddress: label, dropoffCoords: coords }));
    }
    setSearchResults([]);
  }

  function handleUseMyLocation() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        if (pinTarget === "pickup") {
          setForm((f) => ({
            ...f,
            pickupCoords: coords,
            pickupAddress: f.pickupAddress || `${coords.lat}, ${coords.lng}`,
          }));
        } else {
          setForm((f) => ({
            ...f,
            dropoffCoords: coords,
            dropoffAddress: f.dropoffAddress || `${coords.lat}, ${coords.lng}`,
          }));
        }
      },
      () => {}
    );
  }

  function handleMapClick(coords) {
    if (pinTarget === "pickup") {
      setForm((f) => ({
        ...f,
        pickupCoords: coords,
        pickupAddress: f.pickupAddress || `Pinned (${coords.lat}, ${coords.lng})`,
      }));
    } else {
      setForm((f) => ({
        ...f,
        dropoffCoords: coords,
        dropoffAddress: f.dropoffAddress || `Pinned (${coords.lat}, ${coords.lng})`,
      }));
    }
  }

  function handlePhotoUpload(e, onLoaded) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") onLoaded(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function handleMultiPhotoUpload(e, maxCount = 4) {
    const files = Array.from(e.target.files || []).slice(0, maxCount);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setDisputePhotos((prev) => [...prev, reader.result].slice(0, maxCount));
        }
      };
      reader.readAsDataURL(file);
    });
  }

  function handlePostRequest(e) {
    e.preventDefault();
    const numericPrice = Number(form.price);
    if (!form.pickupAddress.trim() || !form.dropoffAddress.trim() || !form.goodsDescription.trim()) {
      alert("Please fill in pickup address, drop-off address, and what goods you are sending.");
      return;
    }
    if (!Number.isFinite(numericPrice) || numericPrice < settings.minPrice) {
      alert(`Minimum price is ${formatNaira(settings.minPrice)}.`);
      return;
    }
    if (!form.prohibitedAck) {
      alert("Please confirm the goods are not on the prohibited list and no passengers are carried.");
      return;
    }

    const newReq = {
      id: `REQ-${Math.floor(1000 + Math.random() * 9000)}`,
      status: "open",
      pickupAddress: form.pickupAddress.trim(),
      pickupCoords: form.pickupCoords,
      dropoffAddress: form.dropoffAddress.trim(),
      dropoffCoords: form.dropoffCoords,
      goodsDescription: form.goodsDescription.trim(),
      recipientPhone: form.recipientPhone.trim(),
      goodsPhoto: form.goodsPhoto,
      pickupPhoto: "",
      vehicleType: form.vehicleType,
      price: numericPrice,
      createdAt: Date.now(),
      slowMatchSimulated: false,
      assignedRiderId: null,
      arrivalAtPickupAt: null,
      deliveryCode: String(Math.floor(1000 + Math.random() * 9000)),
      deliveryCodeVerified: false,
      disputed: false,
      paymentStatus: "unpaid",
      commissionRateSnapshot: settings.commissionRate,
      rating: null,
      messages: [],
      statusEvents: [
        { status: "open", label: "Request posted", at: new Date().toLocaleTimeString() },
      ],
    };

    setRequests((prev) => [newReq, ...prev]);
    setCustomerTab("active");
    playAlertChime(soundEnabled);
    pushNotification(
      "rider",
      `New ${form.vehicleType.toUpperCase()} goods request`,
      `${form.goodsDescription} • ${formatNaira(numericPrice)}`
    );
    addAudit("Customer", "POST_REQUEST", `Created ${newReq.id} (${form.vehicleType}) at ${formatNaira(numericPrice)}`);
    setForm((f) => ({
      ...f,
      goodsDescription: "",
      recipientPhone: "",
      goodsPhoto: "",
      price: "",
      prohibitedAck: false,
    }));
  }

  function handleSendAgain(item) {
    setForm({
      pickupAddress: item.pickupAddress,
      pickupCoords: item.pickupCoords,
      dropoffAddress: item.dropoffAddress,
      dropoffCoords: item.dropoffCoords,
      goodsDescription: item.goodsDescription,
      recipientPhone: item.recipientPhone || "",
      goodsPhoto: item.goodsPhoto || "",
      vehicleType: item.vehicleType,
      price: String(item.price),
      prohibitedAck: false,
    });
    setCustomerTab("send");
  }

  function handleFallbackVehicle(reqId, nextVehicle) {
    updateRequest(reqId, (r) => ({
      ...r,
      vehicleType: nextVehicle,
      slowMatchSimulated: false,
      statusEvents: [
        ...r.statusEvents,
        {
          status: r.status,
          label: `Switched vehicle to ${nextVehicle.toUpperCase()}`,
          at: new Date().toLocaleTimeString(),
        },
      ],
    }));
    addAudit("Customer", "FALLBACK_VEHICLE", `${reqId} switched to ${nextVehicle}`);
  }

  function handleBoostPrice(reqId, delta = 500) {
    updateRequest(reqId, (r) => {
      const nextPrice = Math.max(settings.minPrice, Number(r.price) + delta);
      return {
        ...r,
        price: nextPrice,
        statusEvents: [
          ...r.statusEvents,
          {
            status: r.status,
            label: `Price boosted to ${formatNaira(nextPrice)}`,
            at: new Date().toLocaleTimeString(),
          },
        ],
      };
    });
  }

  function handleSaveEditedPrice(reqId) {
    const val = Number(priceEditValue);
    if (!Number.isFinite(val) || val < settings.minPrice) {
      alert(`Price cannot be below ${formatNaira(settings.minPrice)}.`);
      return;
    }
    updateRequest(reqId, (r) => ({
      ...r,
      price: val,
      statusEvents: [
        ...r.statusEvents,
        {
          status: r.status,
          label: `Price updated to ${formatNaira(val)}`,
          at: new Date().toLocaleTimeString(),
        },
      ],
    }));
    setPriceEditValue("");
  }

  function handleCancelRequest(reqId) {
    const target = requests.find((r) => r.id === reqId);
    if (!target) return;
    if (target.status === "picked_up_awaiting_payment" || target.status === "in_transit") {
      alert("Goods are already picked up/in transit. Please use Report a problem so funds are held for review.");
      return;
    }
    if (target.status === "assigned") {
      const ok = window.confirm("A rider is already assigned. Cancel this request anyway?");
      if (!ok) return;
    }
    updateRequest(reqId, (r) => ({
      ...r,
      status: "cancelled",
      statusEvents: [
        ...r.statusEvents,
        { status: "cancelled", label: "Request cancelled", at: new Date().toLocaleTimeString() },
      ],
    }));
    addAudit("Customer", "CANCEL_REQUEST", `Cancelled ${reqId}`);
  }

  // Atomic first-to-accept handler
  function handleRiderAccept(reqId, customAcceptedPrice = null) {
    if (rider.suspended || !rider.approved || !rider.online) {
      alert("You must be approved, not suspended, and Online to accept jobs.");
      return;
    }
    const existing = requests.find((r) => r.id === reqId);
    if (!existing) return;
    if (existing.status !== "open" || existing.assignedRiderId) {
      setRaceBanner("Another rider already took this job.");
      return;
    }
    if (existing.vehicleType !== rider.vehicleType) {
      alert(`This request requires a ${existing.vehicleType.toUpperCase()}.`);
      return;
    }

    const finalPrice = customAcceptedPrice ?? existing.price;
    updateRequest(reqId, (r) => {
      if (r.status !== "open" || r.assignedRiderId) return r;
      return {
        ...r,
        status: "assigned",
        price: finalPrice,
        assignedRiderId: rider.id,
        statusEvents: [
          ...r.statusEvents,
          {
            status: "assigned",
            label: `Rider assigned (${formatNaira(finalPrice)}) • Heading to pickup`,
            at: new Date().toLocaleTimeString(),
          },
        ],
      };
    });

    setOffers((prev) =>
      prev.map((o) =>
        o.requestId === reqId && o.status === "pending"
          ? { ...o, status: "taken_by_other" }
          : o
      )
    );
    setRaceBanner("");
    setRiderTab("job");
    pushNotification("customer", "Rider assigned", "Your request is now assigned. Rider is heading to pickup.");
    addAudit("Rider", "ACCEPT_JOB", `${rider.id} won ${reqId} at ${formatNaira(finalPrice)}`);
  }

  function handleRiderCounter(reqId, quickDelta = null) {
    if (rider.suspended || !rider.approved || !rider.online) {
      alert("You must be approved, not suspended, and Online to send counteroffers.");
      return;
    }
    const targetReq = requests.find((r) => r.id === reqId);
    if (!targetReq || targetReq.status !== "open") {
      setRaceBanner("This request is no longer open.");
      return;
    }
    const raw =
      quickDelta !== null
        ? Number(targetReq.price) + Number(quickDelta)
        : Number(counterInputByReq[reqId]);
    if (!Number.isFinite(raw) || raw < settings.minPrice) {
      alert(`Counteroffer must be at least ${formatNaira(settings.minPrice)}.`);
      return;
    }

    const newOffer = {
      id: `OFF-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      requestId: reqId,
      riderId: rider.id,
      amount: raw,
      status: "pending", // pending | accepted | declined | taken_by_other
      createdAt: new Date().toLocaleTimeString(),
    };
    setOffers((prev) => [newOffer, ...prev]);
    setCounterInputByReq((prev) => ({ ...prev, [reqId]: "" }));
    pushNotification("customer", "New price counteroffer", `A rider countered with ${formatNaira(raw)}.`);
  }

  function handleCustomerCounterDecision(offerId, decision) {
    const offer = offers.find((o) => o.id === offerId);
    if (!offer) return;
    const req = requests.find((r) => r.id === offer.requestId);
    if (!req || req.status !== "open") return;

    if (decision === "decline") {
      setOffers((prev) => prev.map((o) => (o.id === offerId ? { ...o, status: "declined" } : o)));
      return;
    }

    // Accept counteroffer
    updateRequest(req.id, (r) => ({
      ...r,
      status: "assigned",
      price: offer.amount,
      assignedRiderId: offer.riderId,
      statusEvents: [
        ...r.statusEvents,
        {
          status: "assigned",
          label: `Counteroffer ${formatNaira(offer.amount)} accepted • Rider assigned`,
          at: new Date().toLocaleTimeString(),
        },
      ],
    }));

    setOffers((prev) =>
      prev.map((o) => {
        if (o.requestId !== req.id) return o;
        if (o.id === offerId) return { ...o, status: "accepted" };
        return o.status === "pending" ? { ...o, status: "taken_by_other" } : o;
      })
    );
    addAudit("Customer", "ACCEPT_COUNTER", `Accepted ${offer.id} for ${req.id} at ${formatNaira(offer.amount)}`);
  }

  function handleMarkArrivedAtPickup(reqId) {
    updateRequest(reqId, (r) => ({
      ...r,
      arrivalAtPickupAt: r.arrivalAtPickupAt || Date.now(),
      statusEvents: [
        ...r.statusEvents,
        { status: r.status, label: "Rider arrived at pickup", at: new Date().toLocaleTimeString() },
      ],
    }));
    pushNotification("customer", "Rider at pickup", "The rider has arrived at the pickup point.");
  }

  function handleMarkPickedUp(reqId) {
    if (!pickupPhotoDraft) {
      alert("Please attach a pickup photo of the goods before marking as picked up.");
      return;
    }
    updateRequest(reqId, (r) => ({
      ...r,
      status: "picked_up_awaiting_payment",
      pickupPhoto: pickupPhotoDraft,
      statusEvents: [
        ...r.statusEvents,
        {
          status: "picked_up_awaiting_payment",
          label: "Goods picked up • Awaiting payment",
          at: new Date().toLocaleTimeString(),
        },
      ],
    }));
    setPickupPhotoDraft("");
    pushNotification("customer", "Goods picked up — Pay now", "Payment is required before transit starts.");
    addAudit("Rider", "MARK_PICKED_UP", `Picked up ${reqId} with photo evidence`);
  }

  function handleCustomerPay(reqId, method) {
    updateRequest(reqId, (r) => ({
      ...r,
      status: "in_transit",
      paymentStatus: "held",
      statusEvents: [
        ...r.statusEvents,
        {
          status: "in_transit",
          label: `Paid via ${method} (held until delivery confirmed) • In transit`,
          at: new Date().toLocaleTimeString(),
        },
      ],
    }));
    addAudit("Customer", "PAY_HELD", `Paid ${reqId} via ${method}; funds held`);
  }

  function handleRiderMarkDelivered(reqId) {
    const req = requests.find((r) => r.id === reqId);
    if (!req) return;
    if (req.status !== "in_transit") {
      alert("Delivery can only be marked delivered once payment is completed and goods are in transit.");
      return;
    }
    if (deliveryCodeInput.trim() !== req.deliveryCode) {
      alert("Invalid delivery code. Ask the customer for the in-app delivery code.");
      return;
    }

    updateRequest(reqId, (r) => ({
      ...r,
      status: "delivered_awaiting_confirmation",
      deliveryCodeVerified: true,
      statusEvents: [
        ...r.statusEvents,
        {
          status: "delivered_awaiting_confirmation",
          label: "Delivered with code • Awaiting customer confirmation",
          at: new Date().toLocaleTimeString(),
        },
      ],
    }));
    setDeliveryCodeInput("");
    pushNotification("customer", "Delivery marked delivered", "Confirm delivery to release payment.");
  }

  function handleConfirmDelivery(reqId) {
    const req = requests.find((r) => r.id === reqId);
    if (!req || req.disputed) return;
    const commission = Math.round((req.price * req.commissionRateSnapshot) / 100);
    const netToRider = req.price - commission;

    updateRequest(reqId, (r) => ({
      ...r,
      status: "completed",
      paymentStatus: "released",
      rating: ratingStar,
      statusEvents: [
        ...r.statusEvents,
        {
          status: "completed",
          label: "Delivery confirmed • Payment released",
          at: new Date().toLocaleTimeString(),
        },
      ],
    }));

    setRider((prev) => ({
      ...prev,
      completedCount: prev.completedCount + 1,
      netEarnings: prev.netEarnings + netToRider,
    }));
    addAudit(
      "Customer",
      "CONFIRM_RELEASE",
      `Confirmed ${reqId}; net ${formatNaira(netToRider)} to rider, commission ${formatNaira(commission)}`
    );
  }

  function handleSubmitDispute(reqId, reporterRole) {
    if (!disputeText.trim()) {
      alert("Please describe what happened.");
      return;
    }
    const newDispute = {
      id: `DSP-${Date.now()}`,
      requestId: reqId,
      reporterRole,
      account: disputeText.trim(),
      photos: disputePhotos,
      status: "open", // open | resolved
      outcome: null,
      reason: "",
      decidedBy: "",
      decidedAt: "",
    };
    setDisputes((prev) => [newDispute, ...prev]);
    updateRequest(reqId, (r) => ({
      ...r,
      disputed: true,
      statusEvents: [
        ...r.statusEvents,
        {
          status: r.status,
          label: `Dispute opened by ${reporterRole} • Payment frozen`,
          at: new Date().toLocaleTimeString(),
        },
      ],
    }));
    setDisputeText("");
    setDisputePhotos([]);
    addAudit(reporterRole, "OPEN_DISPUTE", `Opened dispute on ${reqId}; payout frozen`);
  }

  function handleResolveDispute(disputeId, outcome) {
    const d = disputes.find((item) => item.id === disputeId);
    if (!d) return;
    const reason = (disputeReasonById[disputeId] || "").trim();
    if (!reason) {
      alert("Please record a reason for this decision.");
      return;
    }
    const req = requests.find((r) => r.id === d.requestId);
    const commission = req ? Math.round((req.price * req.commissionRateSnapshot) / 100) : 0;
    const riderNet = req ? req.price - commission : 0;

    setDisputes((prev) =>
      prev.map((item) =>
        item.id === disputeId
          ? {
              ...item,
              status: "resolved",
              outcome,
              reason,
              decidedBy: "Admin",
              decidedAt: new Date().toLocaleTimeString(),
            }
          : item
      )
    );

    if (req) {
      const nextPayStatus =
        outcome === "pay_rider" ? "released" : outcome === "refund_customer" ? "refunded" : "split";
      const nextReqStatus = outcome === "refund_customer" ? "refunded" : "completed";
      updateRequest(req.id, (r) => ({
        ...r,
        disputed: false,
        status: nextReqStatus,
        paymentStatus: nextPayStatus,
      }));
      if (outcome === "pay_rider") {
        setRider((prev) => ({ ...prev, netEarnings: prev.netEarnings + riderNet }));
      } else if (outcome === "split_50_50") {
        setRider((prev) => ({ ...prev, netEarnings: prev.netEarnings + Math.round(riderNet / 2) }));
      }
    }
    addAudit("Admin", "RESOLVE_DISPUTE", `${disputeId} (${d.requestId}) -> ${outcome}: ${reason}`);
  }

  const activeCustomerRequest = useMemo(
    () =>
      requests.find((r) =>
        [
          "open",
          "assigned",
          "picked_up_awaiting_payment",
          "in_transit",
          "delivered_awaiting_confirmation",
        ].includes(r.status)
      ),
    [requests]
  );

  const activeRiderJob = useMemo(
    () =>
      requests.find(
        (r) =>
          r.assignedRiderId === rider.id &&
          ["assigned", "picked_up_awaiting_payment", "in_transit", "delivered_awaiting_confirmation"].includes(
            r.status
          )
      ),
    [requests, rider.id]
  );

  const matchingOpenRequests = useMemo(
    () => requests.filter((r) => r.status === "open" && r.vehicleType === rider.vehicleType),
    [requests, rider.vehicleType]
  );

  const totalCommissionEarned = useMemo(() => {
    return requests
      .filter((r) => r.paymentStatus === "released" || r.paymentStatus === "split")
      .reduce((sum, r) => {
        const comm = Math.round((r.price * r.commissionRateSnapshot) / 100);
        return sum + (r.paymentStatus === "split" ? Math.round(comm / 2) : comm);
      }, 0);
  }, [requests]);

  const commissionOnActive = useMemo(() => {
    return requests
      .filter((r) => r.paymentStatus === "held")
      .reduce((sum, r) => sum + Math.round((r.price * r.commissionRateSnapshot) / 100), 0);
  }, [requests]);

  if (screen === "splash") {
    return <SplashScreen onContinue={() => setScreen("auth")} />;
  }

  if (screen === "auth") {
    return (
      <div className="min-h-screen w-full bg-[#eef1ee] flex items-center justify-center p-4">
        <div className="w-full max-w-[440px] bg-white rounded-3xl border border-[#e4e7e4] p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div className="text-3xl font-black italic tracking-tight">
              <span className="text-[#0f1a13]">THE</span>
              <span className="text-[#2e7d46]">GO</span>
            </div>
            <button
              type="button"
              onClick={() => setScreen("splash")}
              className="text-xs font-medium text-[#667085] hover:text-[#0f1a13] cursor-pointer"
            >
              Splash
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 bg-[#eef1ee] p-1 rounded-2xl mb-5">
            <button
              type="button"
              onClick={() => setAuthMode("signup")}
              className={`py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
                authMode === "signup" ? "bg-white text-[#0f1a13] shadow-xs" : "text-[#667085]"
              }`}
            >
              Sign up
            </button>
            <button
              type="button"
              onClick={() => setAuthMode("login")}
              className={`py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
                authMode === "login" ? "bg-white text-[#0f1a13] shadow-xs" : "text-[#667085]"
              }`}
            >
              Log in
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setScreen("app");
            }}
            className="space-y-3.5"
          >
            {authMode === "signup" && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[#0f1a13] mb-1">Full name</label>
                  <input
                    type="text"
                    required
                    value={authForm.name}
                    onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                    placeholder="Enter your full name"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e4e7e4] text-sm focus:outline-none focus:border-[#2e7d46]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0f1a13] mb-1">Phone number</label>
                  <input
                    type="tel"
                    required
                    value={authForm.phone}
                    onChange={(e) => setAuthForm({ ...authForm, phone: e.target.value })}
                    placeholder="Enter phone number"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e4e7e4] text-sm focus:outline-none focus:border-[#2e7d46]"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#0f1a13] mb-1">Email</label>
              <input
                type="email"
                required
                value={authForm.email}
                onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#e4e7e4] text-sm focus:outline-none focus:border-[#2e7d46]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0f1a13] mb-1">Password</label>
              <input
                type="password"
                required
                value={authForm.password}
                onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#e4e7e4] text-sm focus:outline-none focus:border-[#2e7d46]"
              />
            </div>

            {authMode === "signup" && (
              <div>
                <label className="block text-xs font-semibold text-[#0f1a13] mb-1">Join as</label>
                <div className="grid grid-cols-2 gap-2">
                  {["customer", "rider"].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRole(r)}
                      className={`py-2.5 rounded-xl border text-sm font-semibold capitalize transition cursor-pointer ${
                        role === r
                          ? "border-[#2e7d46] bg-[#e8f3ec] text-[#1f5f34]"
                          : "border-[#e4e7e4] text-[#667085]"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-[#2e7d46] hover:bg-[#1f5f34] text-white font-semibold text-sm transition cursor-pointer"
            >
              {authMode === "signup" ? "Create account" : "Log in"}
            </button>
          </form>

          <VasiBrandMark logoUrl={VASI_LOGO_URL} />
        </div>
      </div>
    );
  }

  const netForRiderJob = activeRiderJob
    ? activeRiderJob.price -
      Math.round((activeRiderJob.price * activeRiderJob.commissionRateSnapshot) / 100)
    : 0;

  return (
    <div className="min-h-screen w-full bg-[#eef1ee] text-[#0f1a13] flex flex-col items-center">
      {/* Top Workspace Role Switcher */}
      <div className="w-full max-w-[440px] px-3 pt-3 pb-1 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 bg-white p-1 rounded-2xl border border-[#e4e7e4]">
          {[
            { id: "customer", label: "Customer" },
            { id: "rider", label: "Rider" },
            { id: "admin", label: "Admin" },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setRole(item.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                role === item.id
                  ? "bg-[#2e7d46] text-white"
                  : "text-[#667085] hover:text-[#0f1a13]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setScreen("auth")}
          className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white border border-[#e4e7e4] text-xs font-medium text-[#667085] hover:text-[#0f1a13] cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" /> Auth
        </button>
      </div>

      {/* Main Mobile-First Container */}
      <div className="w-full max-w-[440px] flex-1 flex flex-col pb-20 px-3 pt-2">
        {/* ================= CUSTOMER EXPERIENCE ================= */}
        {role === "customer" && customerTab === "send" && (
          <div className="space-y-3">
            {/* Full-Feel Map Header + Floating Search */}
            <div className="bg-white rounded-3xl border border-[#e4e7e4] p-3 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <div className="text-2xl font-black italic tracking-tight">
                  <span className="text-[#0f1a13]">THE</span>
                  <span className="text-[#2e7d46]">GO</span>
                </div>
                <span className="text-sm font-semibold text-[#0f1a13]">Hi, there</span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPinTarget("pickup")}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                    pinTarget === "pickup"
                      ? "bg-[#2e7d46] text-white"
                      : "bg-[#eef1ee] text-[#0f1a13]"
                  }`}
                >
                  Pin Pickup
                </button>
                <button
                  type="button"
                  onClick={() => setPinTarget("dropoff")}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                    pinTarget === "dropoff"
                      ? "bg-[#2e7d46] text-white"
                      : "bg-[#eef1ee] text-[#0f1a13]"
                  }`}
                >
                  Pin Drop-off
                </button>
                <button
                  type="button"
                  onClick={handleUseMyLocation}
                  className="ml-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#e8f3ec] text-[#1f5f34] text-xs font-semibold cursor-pointer"
                >
                  <Crosshair className="w-3.5 h-3.5" /> Locate
                </button>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => handleAddressSearch(e.target.value)}
                  placeholder={`Search ${pinTarget === "pickup" ? "pickup" : "drop-off"} location...`}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#eef1ee] text-xs text-[#0f1a13] focus:outline-none focus:ring-2 focus:ring-[#2e7d46]"
                />
                {searchResults.length > 0 && (
                  <div className="mt-1 bg-white border border-[#e4e7e4] rounded-xl divide-y divide-[#e4e7e4] max-h-40 overflow-y-auto">
                    {searchResults.map((res) => (
                      <button
                        key={res.place_id}
                        type="button"
                        onClick={() => applySearchResult(res)}
                        className="w-full text-left px-3 py-2 text-xs hover:bg-[#e8f3ec] cursor-pointer"
                      >
                        {res.display_name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <LeafletRouteMap
                pickupCoords={form.pickupCoords}
                dropoffCoords={form.dropoffCoords}
                pinTarget={pinTarget}
                onMapClick={handleMapClick}
                heightClass="h-56"
              />
            </div>

            {/* Send Now Form Card */}
            <form
              onSubmit={handlePostRequest}
              className="bg-white rounded-3xl border border-[#e4e7e4] p-4 shadow-xs space-y-3.5"
            >
              <div className="flex items-center justify-between">
                <h1 className="text-lg font-bold text-[#0f1a13]">Send now</h1>
                <span className="text-[11px] font-medium text-[#667085]">Goods only</span>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Pickup address</label>
                <input
                  type="text"
                  required
                  value={form.pickupAddress}
                  onChange={(e) => setForm({ ...form, pickupAddress: e.target.value })}
                  placeholder="Market, shop, or old house pickup"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#e4e7e4] text-sm focus:outline-none focus:border-[#2e7d46]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Drop-off address</label>
                <input
                  type="text"
                  required
                  value={form.dropoffAddress}
                  onChange={(e) => setForm({ ...form, dropoffAddress: e.target.value })}
                  placeholder="Home or destination address"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#e4e7e4] text-sm focus:outline-none focus:border-[#2e7d46]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">What are you sending?</label>
                <input
                  type="text"
                  required
                  value={form.goodsDescription}
                  onChange={(e) => setForm({ ...form, goodsDescription: e.target.value })}
                  placeholder="e.g. Cartons, market bags, moving boxes"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#e4e7e4] text-sm focus:outline-none focus:border-[#2e7d46]"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Recipient phone (optional)
                  </label>
                  <input
                    type="tel"
                    value={form.recipientPhone}
                    onChange={(e) => setForm({ ...form, recipientPhone: e.target.value })}
                    placeholder="Receiver phone number"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#e4e7e4] text-sm focus:outline-none focus:border-[#2e7d46]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Goods photo (optional)</label>
                  <label className="flex items-center justify-center gap-2 w-full px-3 py-2.5 rounded-xl border border-dashed border-[#e4e7e4] hover:border-[#2e7d46] text-xs font-semibold text-[#1f5f34] bg-[#e8f3ec]/50 cursor-pointer">
                    <ImageIcon className="w-4 h-4" />
                    {form.goodsPhoto ? "Photo attached" : "Upload photo"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handlePhotoUpload(e, (url) => setForm((f) => ({ ...f, goodsPhoto: url })))
                      }
                    />
                  </label>
                </div>
              </div>

              {form.goodsPhoto && (
                <div className="relative">
                  <img
                    src={form.goodsPhoto}
                    alt="Goods preview"
                    className="w-full h-32 object-cover rounded-xl border border-[#e4e7e4]"
                  />
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, goodsPhoto: "" }))}
                    className="absolute top-2 right-2 px-2 py-1 rounded-lg bg-black/70 text-white text-[11px] cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              )}

              {/* Vehicle selection — NO prices on vehicles */}
              <div>
                <label className="block text-xs font-semibold mb-1.5">Vehicle</label>
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { id: "bike", label: "Bike" },
                    { id: "car", label: "Car" },
                    { id: "van", label: "Van" },
                  ].map((v) => {
                    const active = form.vehicleType === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setForm({ ...form, vehicleType: v.id })}
                        className={`min-h-[64px] rounded-2xl border flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                          active
                            ? "border-[#2e7d46] bg-[#e8f3ec] text-[#1f5f34]"
                            : "border-[#e4e7e4] bg-white text-[#0f1a13]"
                        }`}
                      >
                        <VehicleGlyph type={v.id} className="w-5 h-5" />
                        <span className="text-xs font-bold">{v.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Your price offer (₦)</label>
                <input
                  type="number"
                  min={settings.minPrice}
                  step="100"
                  required
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder={`From ${settings.minPrice}`}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#e4e7e4] text-sm font-semibold focus:outline-none focus:border-[#2e7d46]"
                />
                <p className="mt-1 text-[11px] text-[#667085]">
                  The lowest price is {formatNaira(settings.minPrice)}. The first rider to accept your
                  price takes the job.
                </p>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#0f1a13] bg-[#eef1ee] p-3 rounded-xl cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.prohibitedAck}
                  onChange={(e) => setForm({ ...form, prohibitedAck: e.target.checked })}
                  className="mt-0.5 accent-[#2e7d46]"
                />
                <span>
                  Goods only (no passengers) and not on the prohibited list (
                  {settings.prohibitedGoods.slice(1, 3).join(", ")}).
                </span>
              </label>

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl bg-[#2e7d46] hover:bg-[#1f5f34] text-white font-semibold text-sm transition cursor-pointer"
              >
                Post request
              </button>
            </form>
          </div>
        )}

        {role === "customer" && customerTab === "active" && (
          <div className="space-y-3">
            {!activeCustomerRequest ? (
              <div className="bg-white rounded-3xl border border-[#e4e7e4] p-6 text-center space-y-3">
                <Package className="w-9 h-9 text-[#2e7d46] mx-auto" />
                <p className="font-semibold text-sm">No active delivery right now</p>
                <button
                  type="button"
                  onClick={() => setCustomerTab("send")}
                  className="px-4 py-2.5 rounded-2xl bg-[#2e7d46] text-white text-xs font-semibold cursor-pointer"
                >
                  Send goods now
                </button>
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-[#e4e7e4] p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#2e7d46]">
                      {activeCustomerRequest.id} • {activeCustomerRequest.vehicleType.toUpperCase()}
                    </span>
                    <h2 className="text-base font-bold">{activeCustomerRequest.goodsDescription}</h2>
                  </div>
                  <span className="text-sm font-extrabold text-[#0f1a13]">
                    {formatNaira(activeCustomerRequest.price)}
                  </span>
                </div>

                <div className="text-xs space-y-1 bg-[#eef1ee] p-3 rounded-2xl">
                  <p>
                    <span className="font-semibold">Pickup:</span>{" "}
                    {activeCustomerRequest.pickupAddress}
                  </p>
                  <p>
                    <span className="font-semibold">Drop-off:</span>{" "}
                    {activeCustomerRequest.dropoffAddress}
                  </p>
                  {activeCustomerRequest.recipientPhone && (
                    <p>
                      <span className="font-semibold">Recipient phone:</span>{" "}
                      {activeCustomerRequest.recipientPhone}
                    </p>
                  )}
                </div>

                <LeafletRouteMap
                  pickupCoords={activeCustomerRequest.pickupCoords}
                  dropoffCoords={activeCustomerRequest.dropoffCoords}
                  riderCoords={
                    activeCustomerRequest.assignedRiderId &&
                    rider.online &&
                    rider.shareLocation &&
                    activeCustomerRequest.status !== "open"
                      ? rider.currentCoords
                      : null
                  }
                  heightClass="h-44"
                />

                {/* Status tracker */}
                <div className="space-y-1.5">
                  <p className="text-xs font-bold">Status timeline</p>
                  {activeCustomerRequest.statusEvents.map((ev, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between text-xs bg-[#eef1ee]/70 px-3 py-1.5 rounded-xl"
                    >
                      <span>{ev.label}</span>
                      <span className="text-[11px] text-[#667085]">{ev.at}</span>
                    </div>
                  ))}
                </div>

                {/* At pickup arrival alert + waiting timer */}
                {activeCustomerRequest.arrivalAtPickupAt &&
                  activeCustomerRequest.status === "assigned" && (
                    <div className="bg-[#e8f3ec] border border-[#2e7d46]/30 rounded-2xl p-3 flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#1f5f34]">
                        Rider is at pickup point
                      </span>
                      <span className="font-mono font-bold text-[#1f5f34]">
                        {Math.floor((nowTick - activeCustomerRequest.arrivalAtPickupAt) / 60000)}m{" "}
                        {Math.floor(((nowTick - activeCustomerRequest.arrivalAtPickupAt) % 60000) / 1000)}
                        s
                      </span>
                    </div>
                  )}

                {/* Open status: price boost, inline price edit, fallback nudge, counteroffers */}
                {activeCustomerRequest.status === "open" && (
                  <div className="space-y-3 border-t border-[#e4e7e4] pt-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleBoostPrice(activeCustomerRequest.id, 500)}
                        className="px-3 py-2 rounded-xl bg-[#e8f3ec] text-[#1f5f34] text-xs font-semibold cursor-pointer"
                      >
                        +₦500 Boost
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateRequest(activeCustomerRequest.id, { slowMatchSimulated: true })
                        }
                        className="px-3 py-2 rounded-xl bg-[#eef1ee] text-[#0f1a13] text-xs font-semibold cursor-pointer"
                      >
                        Test slow match nudge
                      </button>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="number"
                        min={settings.minPrice}
                        step="100"
                        value={priceEditValue}
                        onChange={(e) => setPriceEditValue(e.target.value)}
                        placeholder={`Edit price (min ${settings.minPrice})`}
                        className="flex-1 px-3 py-2 rounded-xl border border-[#e4e7e4] text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveEditedPrice(activeCustomerRequest.id)}
                        className="px-3.5 py-2 rounded-xl bg-[#0f1a13] text-white text-xs font-semibold cursor-pointer"
                      >
                        Update price
                      </button>
                    </div>

                    {(activeCustomerRequest.slowMatchSimulated ||
                      nowTick - activeCustomerRequest.createdAt > 5 * 60 * 1000) && (
                      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 space-y-2">
                        <p className="text-xs font-semibold text-amber-900">
                          Taking a while to match on {activeCustomerRequest.vehicleType.toUpperCase()}?
                        </p>
                        <div className="flex gap-2">
                          {["bike", "car", "van"]
                            .filter((v) => v !== activeCustomerRequest.vehicleType)
                            .map((nextV) => (
                              <button
                                key={nextV}
                                type="button"
                                onClick={() => handleFallbackVehicle(activeCustomerRequest.id, nextV)}
                                className="px-3 py-1.5 rounded-xl bg-amber-900 text-white text-xs font-semibold capitalize cursor-pointer"
                              >
                                Switch to {nextV}
                              </button>
                            ))}
                        </div>
                      </div>
                    )}

                    {/* Counteroffers (price only until accepted) */}
                    <div className="space-y-2">
                      <p className="text-xs font-bold">Counteroffers (price only)</p>
                      {offers.filter((o) => o.requestId === activeCustomerRequest.id).length === 0 ? (
                        <p className="text-xs text-[#667085]">No counteroffers yet.</p>
                      ) : (
                        offers
                          .filter((o) => o.requestId === activeCustomerRequest.id)
                          .map((off) => (
                            <div
                              key={off.id}
                              className="flex items-center justify-between bg-[#eef1ee] px-3 py-2 rounded-xl text-xs"
                            >
                              <div>
                                <span className="font-bold">{formatNaira(off.amount)}</span>{" "}
                                <span className="text-[#667085]">({off.status})</span>
                              </div>
                              {off.status === "pending" && (
                                <div className="flex gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCustomerCounterDecision(off.id, "accept")
                                    }
                                    className="px-2.5 py-1 rounded-lg bg-[#2e7d46] text-white font-semibold cursor-pointer"
                                  >
                                    Accept
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCustomerCounterDecision(off.id, "decline")
                                    }
                                    className="px-2.5 py-1 rounded-lg bg-white border border-[#e4e7e4] font-semibold cursor-pointer"
                                  >
                                    Decline
                                  </button>
                                </div>
                              )}
                            </div>
                          ))
                      )}
                    </div>
                  </div>
                )}

                {/* Assigned rider card + delivery code + chat */}
                {activeCustomerRequest.assignedRiderId && (
                  <div className="border-t border-[#e4e7e4] pt-3 space-y-3">
                    <div className="flex items-center justify-between bg-[#e8f3ec] p-3 rounded-2xl">
                      <div>
                        <p className="text-xs font-bold text-[#1f5f34]">
                          Rider assigned • ID checked
                        </p>
                        <p className="text-xs text-[#0f1a13]">
                          Vehicle: {rider.vehicleType.toUpperCase()}{" "}
                          {rider.plateNumber ? `• ${rider.plateNumber}` : ""} • ★ {rider.rating}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-xl bg-white text-xs font-mono font-extrabold text-[#1f5f34]">
                        Code: {activeCustomerRequest.deliveryCode}
                      </span>
                    </div>

                    {/* Chat */}
                    <div className="space-y-2">
                      <div className="max-h-28 overflow-y-auto space-y-1.5 bg-[#eef1ee] p-2.5 rounded-xl text-xs">
                        {activeCustomerRequest.messages.length === 0 ? (
                          <p className="text-[#667085]">No messages yet.</p>
                        ) : (
                          activeCustomerRequest.messages.map((m, idx) => (
                            <div key={idx} className="bg-white px-2.5 py-1.5 rounded-lg">
                              <span className="font-bold">{m.sender}: </span>
                              <span>{m.text}</span>
                            </div>
                          ))
                        )}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={chatDraft}
                          onChange={(e) => setChatDraft(e.target.value)}
                          placeholder="Message rider..."
                          className="flex-1 px-3 py-2 rounded-xl border border-[#e4e7e4] text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!chatDraft.trim()) return;
                            updateRequest(activeCustomerRequest.id, (r) => ({
                              ...r,
                              messages: [
                                ...r.messages,
                                { sender: "Customer", text: chatDraft.trim() },
                              ],
                            }));
                            setChatDraft("");
                          }}
                          className="px-3 py-2 rounded-xl bg-[#2e7d46] text-white text-xs font-semibold cursor-pointer"
                        >
                          Send
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Post-pickup payment screen */}
                {activeCustomerRequest.status === "picked_up_awaiting_payment" && (
                  <div className="border-t border-[#e4e7e4] pt-3 space-y-2.5">
                    <p className="text-xs font-bold">
                      Goods picked up — Pay {formatNaira(activeCustomerRequest.price)}
                    </p>
                    <p className="text-[11px] text-[#667085]">
                      Payment is held until you confirm delivery. No extra fees added.
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleCustomerPay(activeCustomerRequest.id, "Card")}
                        className="py-2.5 rounded-xl bg-[#2e7d46] text-white text-xs font-semibold cursor-pointer"
                      >
                        Pay by card
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCustomerPay(activeCustomerRequest.id, "Bank transfer")}
                        className="py-2.5 rounded-xl bg-[#1f5f34] text-white text-xs font-semibold cursor-pointer"
                      >
                        Pay by bank transfer
                      </button>
                    </div>
                  </div>
                )}

                {/* Delivered confirmation */}
                {activeCustomerRequest.status === "delivered_awaiting_confirmation" && (
                  <div className="border-t border-[#e4e7e4] pt-3 space-y-2.5">
                    <p className="text-xs font-bold">Did your goods arrive safely?</p>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setRatingStar(s)}
                          className={`p-1.5 rounded-lg cursor-pointer ${
                            ratingStar >= s ? "text-amber-500" : "text-gray-300"
                          }`}
                        >
                          <Star className="w-5 h-5 fill-current" />
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleConfirmDelivery(activeCustomerRequest.id)}
                      className="w-full py-2.5 rounded-xl bg-[#2e7d46] text-white text-xs font-semibold cursor-pointer"
                    >
                      Confirm delivery & release payment
                    </button>
                    <p className="text-[11px] text-[#667085]">
                      If you do nothing for {settings.confirmationHours}h and proof exists, payment
                      auto-releases.
                    </p>
                  </div>
                )}

                {/* Report problem + Stage-aware cancel */}
                <div className="border-t border-[#e4e7e4] pt-3 space-y-2">
                  <p className="text-xs font-bold">Report a problem (freezes payment)</p>
                  <textarea
                    rows={2}
                    value={disputeText}
                    onChange={(e) => setDisputeText(e.target.value)}
                    placeholder="Describe the issue..."
                    className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4] text-xs"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#eef1ee] text-xs font-semibold cursor-pointer">
                      <ImageIcon className="w-3.5 h-3.5" /> Photos ({disputePhotos.length}/4)
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(e) => handleMultiPhotoUpload(e, 4)}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => handleSubmitDispute(activeCustomerRequest.id, "customer")}
                      className="px-3 py-1.5 rounded-xl bg-[#c0392b] text-white text-xs font-semibold cursor-pointer"
                    >
                      Submit report
                    </button>
                  </div>

                  {activeCustomerRequest.status !== "picked_up_awaiting_payment" &&
                    activeCustomerRequest.status !== "in_transit" && (
                      <button
                        type="button"
                        onClick={() => handleCancelRequest(activeCustomerRequest.id)}
                        className="w-full py-2 rounded-xl border border-[#e4e7e4] text-xs font-semibold text-[#c0392b] cursor-pointer"
                      >
                        Cancel request
                      </button>
                    )}
                </div>
              </div>
            )}
          </div>
        )}

        {role === "customer" && customerTab === "history" && (
          <div className="space-y-2.5">
            {requests.map((item) => (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-[#e4e7e4] p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">{item.id}</span>
                  <span className="text-xs font-semibold uppercase text-[#2e7d46]">
                    {item.status}
                  </span>
                </div>
                <p className="text-xs font-medium">{item.goodsDescription}</p>
                <p className="text-[11px] text-[#667085]">
                  {item.pickupAddress} → {item.dropoffAddress}
                </p>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs font-bold">{formatNaira(item.price)}</span>
                  <button
                    type="button"
                    onClick={() => handleSendAgain(item)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#e8f3ec] text-[#1f5f34] text-xs font-semibold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Send again
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {role === "customer" && customerTab === "profile" && (
          <div className="bg-white rounded-3xl border border-[#e4e7e4] p-4 space-y-4">
            <h2 className="text-base font-bold">Customer profile & settings</h2>
            <div className="space-y-2">
              <p className="text-xs font-bold">Saved addresses</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newSavedAddr.label}
                  onChange={(e) => setNewSavedAddr({ ...newSavedAddr, label: e.target.value })}
                  placeholder="Label (Home, Shop)"
                  className="w-28 px-2.5 py-2 rounded-xl border border-[#e4e7e4] text-xs"
                />
                <input
                  type="text"
                  value={newSavedAddr.address}
                  onChange={(e) => setNewSavedAddr({ ...newSavedAddr, address: e.target.value })}
                  placeholder="Full address"
                  className="flex-1 px-2.5 py-2 rounded-xl border border-[#e4e7e4] text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newSavedAddr.label.trim() || !newSavedAddr.address.trim()) return;
                    setSavedAddresses((prev) => [...prev, newSavedAddr]);
                    setNewSavedAddr({ label: "", address: "" });
                  }}
                  className="px-3 py-2 rounded-xl bg-[#2e7d46] text-white text-xs font-semibold cursor-pointer"
                >
                  Save
                </button>
              </div>
              {savedAddresses.map((sa, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between bg-[#eef1ee] px-3 py-2 rounded-xl text-xs"
                >
                  <div>
                    <span className="font-bold">{sa.label}: </span>
                    <span>{sa.address}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setForm((f) => ({ ...f, pickupAddress: sa.address }));
                      setCustomerTab("send");
                    }}
                    className="text-[#1f5f34] font-semibold cursor-pointer"
                  >
                    Use
                  </button>
                </div>
              ))}
            </div>

            <div className="border-t border-[#e4e7e4] pt-3 space-y-2">
              <p className="text-xs font-bold">Change password</p>
              <input
                type="password"
                value={passwordForm.current}
                onChange={(e) => setPasswordForm({ ...passwordForm, current: e.target.value })}
                placeholder="Current password"
                className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4] text-xs"
              />
              <input
                type="password"
                value={passwordForm.next}
                onChange={(e) => setPasswordForm({ ...passwordForm, next: e.target.value })}
                placeholder="New password"
                className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4] text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  setPasswordForm({
                    current: "",
                    next: "",
                    msg: "Password updated.",
                  })
                }
                className="px-3.5 py-2 rounded-xl bg-[#0f1a13] text-white text-xs font-semibold cursor-pointer"
              >
                Update password
              </button>
              {passwordForm.msg && (
                <p className="text-xs text-[#2e7d46] font-medium">{passwordForm.msg}</p>
              )}
            </div>
          </div>
        )}

        {/* ================= RIDER EXPERIENCE ================= */}
        {role === "rider" && (
          <div className="space-y-3">
            {/* Rider Status Header */}
            <div className="bg-white rounded-3xl border border-[#e4e7e4] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold uppercase text-[#2e7d46]">
                    Rider • {rider.vehicleType.toUpperCase()}
                  </span>
                  <h2 className="text-base font-bold">
                    {rider.fullName || "Rider account"}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSoundEnabled((s) => !s)}
                    className="p-2 rounded-xl bg-[#eef1ee] text-[#0f1a13] cursor-pointer"
                    title="Toggle alert sound"
                  >
                    {soundEnabled ? (
                      <Volume2 className="w-4 h-4" />
                    ) : (
                      <VolumeX className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={!rider.approved || rider.suspended}
                    onClick={() => setRider((r) => ({ ...r, online: !r.online }))}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                      rider.online && rider.approved && !rider.suspended
                        ? "bg-[#2e7d46] text-white"
                        : "bg-[#eef1ee] text-[#667085]"
                    }`}
                  >
                    {rider.suspended
                      ? "Suspended"
                      : !rider.approved
                      ? "Pending approval"
                      : rider.online
                      ? "Online"
                      : "Offline"}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-[#e8f3ec] rounded-2xl p-2.5">
                  <p className="text-[11px] text-[#1f5f34]">Net earnings</p>
                  <p className="text-sm font-extrabold text-[#1f5f34]">
                    {formatNaira(rider.netEarnings)}
                  </p>
                </div>
                <div className="bg-[#eef1ee] rounded-2xl p-2.5">
                  <p className="text-[11px] text-[#667085]">Completed</p>
                  <p className="text-sm font-extrabold">{rider.completedCount}</p>
                </div>
                <div className="bg-[#eef1ee] rounded-2xl p-2.5">
                  <p className="text-[11px] text-[#667085]">Rating</p>
                  <p className="text-sm font-extrabold">★ {rider.rating}</p>
                </div>
              </div>
              <p className="text-[11px] text-[#667085]">
                Net amounts shown after THEGO service fee deduction.
              </p>
            </div>

            {raceBanner && (
              <div className="bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold px-4 py-2.5 rounded-2xl flex items-center justify-between">
                <span>{raceBanner}</span>
                <button
                  type="button"
                  onClick={() => setRaceBanner("")}
                  className="underline ml-2 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            {riderTab === "requests" && (
              <div className="space-y-2.5">
                {matchingOpenRequests.length === 0 ? (
                  <div className="bg-white rounded-3xl border border-[#e4e7e4] p-6 text-center text-xs text-[#667085]">
                    No open {rider.vehicleType.toUpperCase()} requests right now.
                  </div>
                ) : (
                  matchingOpenRequests.map((req) => {
                    const distKm = activeRiderJob
                      ? haversineKm(activeRiderJob.dropoffCoords, req.pickupCoords)
                      : null;
                    const myOffers = offers.filter(
                      (o) => o.requestId === req.id && o.riderId === rider.id
                    );

                    return (
                      <div
                        key={req.id}
                        className="bg-white rounded-3xl border border-[#e4e7e4] p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase text-[#2e7d46]">
                            {req.id} • {req.vehicleType.toUpperCase()}
                          </span>
                          {distKm !== null && distKm <= 6 && (
                            <span className="px-2 py-0.5 rounded-full bg-[#e8f3ec] text-[#1f5f34] text-[10px] font-bold">
                              {distKm.toFixed(1)} km from drop-off
                            </span>
                          )}
                        </div>

                        <p className="text-sm font-bold">{req.goodsDescription}</p>
                        <div className="text-xs text-[#667085] space-y-0.5">
                          <p>Pickup: {req.pickupAddress}</p>
                          <p>Drop-off: {req.dropoffAddress}</p>
                        </div>

                        <div className="flex items-center justify-between bg-[#eef1ee] px-3 py-2 rounded-2xl">
                          <span className="text-xs font-medium">Posted price</span>
                          <span className="text-base font-extrabold text-[#0f1a13]">
                            {formatNaira(req.price)}
                          </span>
                        </div>

                        {/* First-to-accept */}
                        <button
                          type="button"
                          onClick={() => handleRiderAccept(req.id)}
                          className="w-full py-3 rounded-2xl bg-[#2e7d46] hover:bg-[#1f5f34] text-white text-xs font-bold cursor-pointer"
                        >
                          Accept at {formatNaira(req.price)}
                        </button>

                        {/* Quick counter chips + custom counter (does not block others from accepting) */}
                        <div className="space-y-2 pt-1">
                          <div className="flex items-center gap-1.5">
                            {[500, 1000, 1500].map((chip) => (
                              <button
                                key={chip}
                                type="button"
                                onClick={() => handleRiderCounter(req.id, chip)}
                                className="px-2.5 py-1.5 rounded-xl bg-[#e8f3ec] text-[#1f5f34] text-xs font-semibold cursor-pointer"
                              >
                                +₦{chip}
                              </button>
                            ))}
                          </div>
                          <div className="flex gap-2">
                            <input
                              type="number"
                              min={settings.minPrice}
                              step="100"
                              value={counterInputByReq[req.id] || ""}
                              onChange={(e) =>
                                setCounterInputByReq((prev) => ({
                                  ...prev,
                                  [req.id]: e.target.value,
                                }))
                              }
                              placeholder={`Counter price (min ${settings.minPrice})`}
                              className="flex-1 px-3 py-2 rounded-xl border border-[#e4e7e4] text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => handleRiderCounter(req.id, null)}
                              className="px-3.5 py-2 rounded-xl bg-[#0f1a13] text-white text-xs font-semibold cursor-pointer"
                            >
                              Counter
                            </button>
                          </div>
                        </div>

                        {myOffers.length > 0 && (
                          <div className="text-[11px] text-[#667085] space-y-1">
                            {myOffers.map((mo) => (
                              <div key={mo.id}>
                                Your counter: <strong>{formatNaira(mo.amount)}</strong> — {mo.status}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {riderTab === "job" && (
              <div className="space-y-3">
                {!activeRiderJob ? (
                  <div className="bg-white rounded-3xl border border-[#e4e7e4] p-6 text-center text-xs text-[#667085]">
                    No active job assigned.
                  </div>
                ) : (
                  <div className="bg-white rounded-3xl border border-[#e4e7e4] p-4 space-y-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#2e7d46]">
                        {activeRiderJob.id} • {activeRiderJob.status}
                      </span>
                      <span className="text-sm font-extrabold">
                        Net: {formatNaira(netForRiderJob)}
                      </span>
                    </div>

                    <LeafletRouteMap
                      pickupCoords={activeRiderJob.pickupCoords}
                      dropoffCoords={activeRiderJob.dropoffCoords}
                      riderCoords={rider.shareLocation ? rider.currentCoords : null}
                      heightClass="h-44"
                    />

                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium">Share location while app open</span>
                      <button
                        type="button"
                        onClick={() =>
                          setRider((r) => ({ ...r, shareLocation: !r.shareLocation }))
                        }
                        className="px-3 py-1 rounded-full bg-[#eef1ee] font-semibold cursor-pointer"
                      >
                        {rider.shareLocation ? "ON" : "OFF"}
                      </button>
                    </div>

                    <div className="text-xs bg-[#eef1ee] p-3 rounded-2xl space-y-1">
                      <p>
                        <strong>Pickup:</strong> {activeRiderJob.pickupAddress}
                      </p>
                      <p>
                        <strong>Drop-off:</strong> {activeRiderJob.dropoffAddress}
                      </p>
                      {activeRiderJob.recipientPhone && (
                        <p className="flex items-center justify-between pt-1">
                          <span>
                            <strong>Recipient:</strong> {activeRiderJob.recipientPhone}
                          </span>
                          <a
                            href={`tel:${activeRiderJob.recipientPhone}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2e7d46] text-white font-semibold"
                          >
                            <Phone className="w-3 h-3" /> Call recipient
                          </a>
                        </p>
                      )}
                    </div>

                    {activeRiderJob.status === "assigned" && (
                      <div className="space-y-2.5">
                        <button
                          type="button"
                          onClick={() => handleMarkArrivedAtPickup(activeRiderJob.id)}
                          className="w-full py-2.5 rounded-xl bg-[#e8f3ec] text-[#1f5f34] text-xs font-bold cursor-pointer"
                        >
                          I&apos;ve arrived at pickup
                        </button>

                        {activeRiderJob.arrivalAtPickupAt && (
                          <div className="flex items-center justify-between bg-[#eef1ee] px-3 py-2 rounded-xl text-xs">
                            <span>Waiting at pickup</span>
                            <span className="font-mono font-bold">
                              {Math.floor((nowTick - activeRiderJob.arrivalAtPickupAt) / 60000)}m{" "}
                              {Math.floor(
                                ((nowTick - activeRiderJob.arrivalAtPickupAt) % 60000) / 1000
                              )}
                              s
                            </span>
                          </div>
                        )}

                        <div className="space-y-2 bg-[#eef1ee]/70 p-3 rounded-2xl">
                          <label className="flex items-center justify-center gap-2 py-2 px-3 rounded-xl border border-dashed border-[#2e7d46] bg-white text-xs font-semibold text-[#1f5f34] cursor-pointer">
                            <ImageIcon className="w-4 h-4" />
                            {pickupPhotoDraft
                              ? "Pickup photo attached"
                              : "Attach pickup photo (required)"}
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) =>
                                handlePhotoUpload(e, (url) => setPickupPhotoDraft(url))
                              }
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => handleMarkPickedUp(activeRiderJob.id)}
                            className="w-full py-3 rounded-xl bg-[#2e7d46] text-white text-xs font-bold cursor-pointer"
                          >
                            Mark goods as picked up
                          </button>
                          <p className="text-[10px] text-[#667085]">
                            THEGO is a neutral marketplace and does not employ riders or own goods.
                          </p>
                        </div>
                      </div>
                    )}

                    {activeRiderJob.status === "picked_up_awaiting_payment" && (
                      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-xs text-amber-900 font-medium">
                        Waiting for customer payment before transit begins.
                      </div>
                    )}

                    {activeRiderJob.status === "in_transit" && (
                      <div className="space-y-2">
                        <label className="block text-xs font-bold">
                          Enter customer delivery code
                        </label>
                        <input
                          type="text"
                          value={deliveryCodeInput}
                          onChange={(e) => setDeliveryCodeInput(e.target.value)}
                          placeholder="4-digit code"
                          className="w-full px-3 py-2.5 rounded-xl border border-[#e4e7e4] text-sm font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => handleRiderMarkDelivered(activeRiderJob.id)}
                          className="w-full py-3 rounded-xl bg-[#2e7d46] text-white text-xs font-bold cursor-pointer"
                        >
                          Mark as delivered
                        </button>
                      </div>
                    )}

                    {/* Rider report customer */}
                    <div className="border-t border-[#e4e7e4] pt-3 space-y-2">
                      <p className="text-xs font-bold">Report the customer</p>
                      <textarea
                        rows={2}
                        value={disputeText}
                        onChange={(e) => setDisputeText(e.target.value)}
                        placeholder="Describe issue..."
                        className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4] text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleSubmitDispute(activeRiderJob.id, "rider")}
                        className="px-3 py-1.5 rounded-xl bg-[#c0392b] text-white text-xs font-semibold cursor-pointer"
                      >
                        Submit rider report
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {riderTab === "history" && (
              <div className="space-y-2">
                {requests
                  .filter((r) => r.assignedRiderId === rider.id)
                  .map((r) => {
                    const net =
                      r.price - Math.round((r.price * r.commissionRateSnapshot) / 100);
                    return (
                      <div
                        key={r.id}
                        className="bg-white rounded-2xl border border-[#e4e7e4] p-3.5 flex items-center justify-between text-xs"
                      >
                        <div>
                          <p className="font-bold">
                            {r.id} • {r.goodsDescription}
                          </p>
                          <p className="text-[#667085]">{r.status}</p>
                        </div>
                        <span className="font-extrabold text-[#1f5f34]">{formatNaira(net)}</span>
                      </div>
                    );
                  })}
              </div>
            )}

            {riderTab === "profile" && (
              <div className="bg-white rounded-3xl border border-[#e4e7e4] p-4 space-y-3">
                <h2 className="text-base font-bold">Rider profile & payout bank account</h2>
                <div className="text-xs space-y-1 bg-[#eef1ee] p-3 rounded-2xl">
                  <p>
                    <strong>Vehicle:</strong> {rider.vehicleType.toUpperCase()}
                  </p>
                  <p>
                    <strong>Bank:</strong> {rider.bankName || "Not set"} •{" "}
                    {rider.accountNumber || "—"}
                  </p>
                  <p>
                    <strong>Account name:</strong> {rider.accountName || "—"}
                  </p>
                </div>

                <div className="space-y-2 border-t border-[#e4e7e4] pt-3">
                  <p className="text-xs font-bold">Update bank account (re-auth required)</p>
                  <input
                    type="text"
                    value={bankEditDraft.bankName}
                    onChange={(e) =>
                      setBankEditDraft({ ...bankEditDraft, bankName: e.target.value })
                    }
                    placeholder="Bank name"
                    className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4] text-xs"
                  />
                  <input
                    type="text"
                    value={bankEditDraft.accountNumber}
                    onChange={(e) =>
                      setBankEditDraft({ ...bankEditDraft, accountNumber: e.target.value })
                    }
                    placeholder="Account number"
                    className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4] text-xs"
                  />
                  <input
                    type="text"
                    value={bankEditDraft.accountName}
                    onChange={(e) =>
                      setBankEditDraft({ ...bankEditDraft, accountName: e.target.value })
                    }
                    placeholder="Account holder name"
                    className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4] text-xs"
                  />
                  <input
                    type="password"
                    value={bankReauthPass}
                    onChange={(e) => setBankReauthPass(e.target.value)}
                    placeholder="Re-enter password to confirm"
                    className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4] text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!bankReauthPass.trim() || !bankEditDraft.accountNumber.trim()) {
                        alert("Enter bank details and password to confirm.");
                        return;
                      }
                      setRider((r) => ({
                        ...r,
                        bankName: bankEditDraft.bankName || r.bankName,
                        accountNumber: bankEditDraft.accountNumber,
                        accountName: bankEditDraft.accountName || r.accountName,
                      }));
                      setBankReauthPass("");
                      setBankNotice("Bank details updated after re-authentication (audit logged).");
                      addAudit("Rider", "BANK_CHANGE", "Updated payout bank account");
                    }}
                    className="w-full py-2.5 rounded-xl bg-[#2e7d46] text-white text-xs font-semibold cursor-pointer"
                  >
                    Save bank details
                  </button>
                  {bankNotice && (
                    <p className="text-xs text-[#2e7d46] font-medium">{bankNotice}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= ADMIN EXPERIENCE ================= */}
        {role === "admin" && (
          <div className="space-y-3">
            <div className="bg-white rounded-3xl border border-[#e4e7e4] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">Admin dashboard</h2>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#e8f3ec] text-[#1f5f34]">
                  Rate: {settings.commissionRate}%
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="bg-[#eef1ee] p-3 rounded-2xl">
                  <p className="text-[11px] text-[#667085]">Commission earned</p>
                  <p className="text-sm font-extrabold">{formatNaira(totalCommissionEarned)}</p>
                </div>
                <div className="bg-[#eef1ee] p-3 rounded-2xl">
                  <p className="text-[11px] text-[#667085]">Commission on active</p>
                  <p className="text-sm font-extrabold">{formatNaira(commissionOnActive)}</p>
                </div>
              </div>

              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {["overview", "riders", "disputes", "settings"].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setAdminTab(tab)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize cursor-pointer ${
                      adminTab === tab
                        ? "bg-[#2e7d46] text-white"
                        : "bg-[#eef1ee] text-[#667085]"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {adminTab === "overview" && (
              <div className="space-y-2.5">
                <div className="bg-white rounded-3xl border border-[#e4e7e4] p-4 space-y-2">
                  <p className="text-xs font-bold">Deliveries ({requests.length})</p>
                  {requests.map((r) => {
                    const comm = Math.round((r.price * r.commissionRateSnapshot) / 100);
                    return (
                      <div
                        key={r.id}
                        className="flex items-center justify-between text-xs bg-[#eef1ee] px-3 py-2 rounded-xl"
                      >
                        <div>
                          <p className="font-bold">
                            {r.id} • {r.status}
                          </p>
                          <p className="text-[#667085]">
                            Payment: {r.paymentStatus} {r.disputed ? "• DISPUTED" : ""}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold">{formatNaira(r.price)}</p>
                          <p className="text-[11px] text-[#1f5f34]">Fee: {formatNaira(comm)}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="bg-white rounded-3xl border border-[#e4e7e4] p-4 space-y-2">
                  <p className="text-xs font-bold">Audit log</p>
                  {auditLog.length === 0 ? (
                    <p className="text-xs text-[#667085]">No audit events yet.</p>
                  ) : (
                    auditLog.slice(0, 8).map((a) => (
                      <div key={a.id} className="text-[11px] bg-[#eef1ee] px-3 py-1.5 rounded-xl">
                        <span className="font-bold">{a.actor}:</span> {a.detail}{" "}
                        <span className="text-[#667085]">({a.at})</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {adminTab === "riders" && (
              <div className="bg-white rounded-3xl border border-[#e4e7e4] p-4 space-y-3">
                <p className="text-xs font-bold">Rider controls</p>
                <div className="flex items-center justify-between bg-[#eef1ee] p-3 rounded-2xl text-xs">
                  <div>
                    <p className="font-bold">
                      {rider.fullName || "Rider"} ({rider.vehicleType.toUpperCase()})
                    </p>
                    <p className="text-[#667085]">
                      Approved: {rider.approved ? "Yes" : "No"} • Suspended:{" "}
                      {rider.suspended ? "Yes" : "No"}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setRider((r) => ({ ...r, approved: !r.approved }))
                      }
                      className="px-2.5 py-1.5 rounded-xl bg-[#2e7d46] text-white font-semibold cursor-pointer"
                    >
                      {rider.approved ? "Unapprove" : "Approve"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setRider((r) => ({
                          ...r,
                          suspended: !r.suspended,
                          online: !r.suspended ? false : r.online,
                        }))
                      }
                      className="px-2.5 py-1.5 rounded-xl bg-[#c0392b] text-white font-semibold cursor-pointer"
                    >
                      {rider.suspended ? "Reinstate" : "Suspend"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {adminTab === "disputes" && (
              <div className="space-y-2.5">
                {disputes.length === 0 ? (
                  <div className="bg-white rounded-3xl border border-[#e4e7e4] p-5 text-xs text-[#667085]">
                    No disputes filed.
                  </div>
                ) : (
                  disputes.map((d) => (
                    <div
                      key={d.id}
                      className="bg-white rounded-3xl border border-[#e4e7e4] p-4 space-y-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold">
                          {d.id} • {d.requestId} ({d.reporterRole})
                        </span>
                        <span className="font-semibold uppercase">{d.status}</span>
                      </div>
                      <p>{d.account}</p>
                      {d.photos.length > 0 && (
                        <div className="grid grid-cols-2 gap-2">
                          {d.photos.map((ph, idx) => (
                            <img
                              key={idx}
                              src={ph}
                              alt="Evidence"
                              className="w-full h-24 object-cover rounded-xl"
                            />
                          ))}
                        </div>
                      )}
                      {d.status === "open" ? (
                        <div className="space-y-2 pt-1">
                          <input
                            type="text"
                            value={disputeReasonById[d.id] || ""}
                            onChange={(e) =>
                              setDisputeReasonById((prev) => ({
                                ...prev,
                                [d.id]: e.target.value,
                              }))
                            }
                            placeholder="Decision reason (required)..."
                            className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4] text-xs"
                          />
                          <div className="grid grid-cols-3 gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleResolveDispute(d.id, "pay_rider")}
                              className="py-2 rounded-xl bg-[#2e7d46] text-white font-semibold cursor-pointer"
                            >
                              Pay rider
                            </button>
                            <button
                              type="button"
                              onClick={() => handleResolveDispute(d.id, "refund_customer")}
                              className="py-2 rounded-xl bg-[#0f1a13] text-white font-semibold cursor-pointer"
                            >
                              Refund
                            </button>
                            <button
                              type="button"
                              onClick={() => handleResolveDispute(d.id, "split_50_50")}
                              className="py-2 rounded-xl bg-[#1f5f34] text-white font-semibold cursor-pointer"
                            >
                              Split 50/50
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-[#1f5f34] font-semibold">
                          Settled: {d.outcome} — {d.reason}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {adminTab === "settings" && (
              <div className="bg-white rounded-3xl border border-[#e4e7e4] p-4 space-y-3 text-xs">
                <p className="font-bold">Platform settings</p>
                <div>
                  <label className="block font-semibold mb-1">
                    Commission rate (%) — new jobs only
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="80"
                    value={settings.commissionRate}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        commissionRate: Number(e.target.value || 0),
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Minimum price (₦)</label>
                  <input
                    type="number"
                    min="500"
                    step="100"
                    value={settings.minPrice}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        minPrice: Number(e.target.value || 2500),
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#e4e7e4]"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Navigation */}
      {role === "customer" && (
        <nav className="fixed bottom-0 inset-x-0 flex justify-center pointer-events-none z-30">
          <div className="w-full max-w-[440px] bg-white border-t border-[#e4e7e4] px-2 py-2 flex items-center justify-around pointer-events-auto">
            {[
              { id: "send", label: "Send", icon: Package },
              { id: "active", label: "Active", icon: Route },
              { id: "history", label: "History", icon: History },
              { id: "profile", label: "Profile", icon: User },
            ].map((item) => {
              const Icon = item.icon;
              const active = customerTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCustomerTab(item.id)}
                  className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-semibold cursor-pointer ${
                    active ? "text-[#2e7d46]" : "text-[#667085]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {role === "rider" && (
        <nav className="fixed bottom-0 inset-x-0 flex justify-center pointer-events-none z-30">
          <div className="w-full max-w-[440px] bg-white border-t border-[#e4e7e4] px-2 py-2 flex items-center justify-around pointer-events-auto">
            {[
              { id: "requests", label: "Requests", icon: Package },
              { id: "job", label: "Current job", icon: Route },
              { id: "history", label: "History", icon: History },
              { id: "profile", label: "Profile", icon: User },
            ].map((item) => {
              const Icon = item.icon;
              const active = riderTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setRiderTab(item.id)}
                  className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-semibold cursor-pointer ${
                    active ? "text-[#2e7d46]" : "text-[#667085]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
