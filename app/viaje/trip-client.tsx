"use client";

import { useEffect, useRef, useState, startTransition } from "react";
import {
  estimateFuelUsedForDistance,
  estimateInstantConsumptionL100,
  haversineDistanceKm
} from "@/lib/fuel-estimation";

type VehicleLiveData = {
  id: string;
  name: string;
  fuelRemainingValue: number;
  tankCapacityValue: number;
  baseConsumptionValue: number;
  confidence: string;
  lowFuel: boolean;
};

type PositionSnapshot = {
  latitude: number;
  longitude: number;
  speedKmh: number;
  headingDeg: number | null;
  accuracyM: number | null;
  altitudeM: number | null;
  recordedAt: string;
};

type TripClientProps = {
  vehicle: VehicleLiveData;
};

export function TripClient({ vehicle }: TripClientProps) {
  const [isTracking, setIsTracking] = useState(false);
  const [statusText, setStatusText] = useState("Listo para arrancar");
  const [speedKmh, setSpeedKmh] = useState(0);
  const [consumptionL100, setConsumptionL100] = useState(0);
  const [fuelRemainingL, setFuelRemainingL] = useState(vehicle.fuelRemainingValue);
  const [rangeKm, setRangeKm] = useState(0);
  const [distanceKm, setDistanceKm] = useState(0);
  const [tripId, setTripId] = useState<string | null>(null);
  const fuelRatio = vehicle.tankCapacityValue > 0 ? fuelRemainingL / vehicle.tankCapacityValue : 0;
  const needleRotation = -72 + Math.max(0, Math.min(1, fuelRatio)) * 144;
  const lowFuel = fuelRemainingL < 4;

  const watchIdRef = useRef<number | null>(null);
  const lastPointRef = useRef<PositionSnapshot | null>(null);
  const speedRef = useRef(0);
  const fuelRef = useRef(vehicle.fuelRemainingValue);
  const distanceRef = useRef(0);
  const pointBufferRef = useRef<PositionSnapshot[]>([]);
  const segmentFuelBufferRef = useRef<number[]>([]);
  const tripStartedAtRef = useRef<string | null>(null);

  useEffect(() => {
    const averageConsumption = consumptionL100 > 0 ? consumptionL100 : vehicle.baseConsumptionValue;
    const nextRange = averageConsumption > 0 ? (fuelRemainingL / averageConsumption) * 100 : 0;
    setRangeKm(Number(nextRange.toFixed(1)));
  }, [consumptionL100, fuelRemainingL, vehicle.baseConsumptionValue]);

  async function flushPoints(targetTripId: string) {
    if (pointBufferRef.current.length === 0) {
      return;
    }

    const points = pointBufferRef.current.map((point, index) => ({
      ...point,
      estimatedSegmentFuelL: segmentFuelBufferRef.current[index] ?? 0
    }));

    pointBufferRef.current = [];
    segmentFuelBufferRef.current = [];

    await fetch(`/api/trips/${targetTripId}/points`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ points })
    });
  }

  async function startTrip() {
    if (!navigator.geolocation) {
      setStatusText("Geolocalización no disponible");
      return;
    }

    const startedAt = new Date().toISOString();
    const response = await fetch("/api/trips", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        vehicleId: vehicle.id,
        startedAt,
        startedWithFuelL: fuelRef.current
      })
    });

    const payload = await response.json();
    const newTripId = payload.data.id as string;

    setTripId(newTripId);
    tripStartedAtRef.current = startedAt;
    setIsTracking(true);
    setStatusText("Buscando posición...");

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        startTransition(() => {
          const currentPoint: PositionSnapshot = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            speedKmh:
              position.coords.speed && position.coords.speed > 0
                ? Number((position.coords.speed * 3.6).toFixed(1))
                : speedRef.current,
            headingDeg:
              typeof position.coords.heading === "number" ? position.coords.heading : null,
            accuracyM:
              typeof position.coords.accuracy === "number" ? position.coords.accuracy : null,
            altitudeM:
              typeof position.coords.altitude === "number" ? position.coords.altitude : null,
            recordedAt: new Date(position.timestamp).toISOString()
          };

          let segmentDistanceKm = 0;

          if (lastPointRef.current) {
            segmentDistanceKm = haversineDistanceKm(lastPointRef.current, currentPoint);
          }

          const instantConsumption = estimateInstantConsumptionL100({
            speedKmh: currentPoint.speedKmh,
            previousSpeedKmh: speedRef.current
          });
          const segmentFuelUsed = estimateFuelUsedForDistance(segmentDistanceKm, instantConsumption);

          speedRef.current = currentPoint.speedKmh;
          fuelRef.current = Math.max(0, fuelRef.current - segmentFuelUsed);
          distanceRef.current += segmentDistanceKm;
          lastPointRef.current = currentPoint;
          pointBufferRef.current.push(currentPoint);
          segmentFuelBufferRef.current.push(segmentFuelUsed);

          setSpeedKmh(currentPoint.speedKmh);
          setConsumptionL100(instantConsumption);
          setFuelRemainingL(Number(fuelRef.current.toFixed(2)));
          setDistanceKm(Number(distanceRef.current.toFixed(2)));
          setStatusText("Viaje en curso");

          if (newTripId && pointBufferRef.current.length >= 5) {
            void flushPoints(newTripId);
          }
        });
      },
      () => {
        setStatusText("No se pudo leer la posición");
      },
      {
        enableHighAccuracy: true,
        maximumAge: 2000,
        timeout: 10000
      }
    );
  }

  async function stopTrip() {
    if (!tripId) {
      return;
    }

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }

    await flushPoints(tripId);

    const durationS = tripStartedAtRef.current
      ? Math.max(1, Math.round((Date.now() - new Date(tripStartedAtRef.current).getTime()) / 1000))
      : 0;
    const avgSpeedKmh = durationS > 0 ? (distanceRef.current / durationS) * 3600 : 0;

    await fetch(`/api/trips/${tripId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        endedAt: new Date().toISOString(),
        status: "COMPLETED",
        distanceKm: Number(distanceRef.current.toFixed(2)),
        durationS,
        avgSpeedKmh: Number(avgSpeedKmh.toFixed(2)),
        maxSpeedKmh: speedRef.current,
        estimatedFuelUsedL: Number((vehicle.fuelRemainingValue - fuelRef.current).toFixed(2)),
        endedWithFuelL: Number(fuelRef.current.toFixed(2))
      })
    });

    setIsTracking(false);
    setStatusText("Viaje guardado");
  }

  return (
    <>
      <div className={`tripStage${isTracking ? " tripStageActive" : ""}`}>
        <div className="gaugePanel">
          <div className="analogGaugeWrap">
            <div className="analogGauge">
              <div className="gaugeBezelOuter" />
              <div className="gaugeBezelInner" />
              <div className="gaugeFace" />
            <div className="gaugeTicks">
              <span className="tick tickLeftFar" />
              <span className="tick tickLeftMid" />
              <span className="tick tickHalf" />
              <span className="tick tickRightMid" />
              <span className="tick tickRightFar" />
            </div>
              <div className="gaugeHalf">
                <span>1</span>
                <span className="gaugeHalfSlash">/</span>
                <span>2</span>
              </div>
              <div className="gaugeMin">E</div>
              <div className="gaugeMax">F</div>
              <div className="gaugeFuelLabel">FUEL</div>
              <div className="gaugePump">⛽</div>
              <div className="gaugeNeedle" style={{ transform: `translateX(-50%) rotate(${needleRotation}deg)` }} />
              <div className="gaugeCenter" />
            </div>
          </div>

          {!isTracking ? (
            <div className="readoutHero">
              <span>Restante</span>
              <strong>{fuelRemainingL.toFixed(2)} L</strong>
              <small>{rangeKm.toFixed(0)} km estimados</small>
            </div>
          ) : null}
        </div>

        <div className={`liveCorners${isTracking ? " liveCornersVisible" : ""}`}>
          <div className="cornerMetric cornerTopLeft">
            <span>Consumo</span>
            <strong>{consumptionL100.toFixed(1)} L/100</strong>
          </div>
          <div className="cornerMetric cornerTopRight">
            <span>Remanente</span>
            <strong>{fuelRemainingL.toFixed(2)} L</strong>
          </div>
          <div className="cornerMetric cornerBottomLeft">
            <span>Recorridos</span>
            <strong>{distanceKm.toFixed(2)} km</strong>
          </div>
          <div className="cornerMetric cornerBottomRight">
            <span>Restantes</span>
            <strong>{rangeKm.toFixed(0)} km</strong>
          </div>
        </div>
      </div>

      {!isTracking ? (
        <div className="digitalReadout">
          <div className="readoutBlock">
            <span>Litros</span>
            <strong>{fuelRemainingL.toFixed(2)} L</strong>
          </div>
          <div className="readoutBlock">
            <span>Consumo</span>
            <strong>{consumptionL100.toFixed(1)} L/100</strong>
          </div>
          <div className="readoutBlock">
            <span>Base</span>
            <strong>{vehicle.baseConsumptionValue.toFixed(1)} L/100</strong>
          </div>
          <div className="readoutBlock">
            <span>Velocidad</span>
            <strong>{speedKmh.toFixed(0)} km/h</strong>
          </div>
          <div className="readoutBlock">
            <span>Rango</span>
            <strong>{rangeKm.toFixed(0)} km</strong>
          </div>
          <div className="readoutBlock">
            <span>Distancia</span>
            <strong>{distanceKm.toFixed(2)} km</strong>
          </div>
          <div className="readoutBlock">
            <span>Estado</span>
            <strong>{statusText}</strong>
          </div>
        </div>
      ) : (
        <div className="statusInline">{statusText}</div>
      )}

      {lowFuel ? (
        <div className="warningCard">
          <strong>Reserva baja</strong>
          <span>Quedan menos de 4 litros en el depósito.</span>
        </div>
      ) : null}

      <div className="remainingRow">
        <div className="miniStat">
          <span>Moto</span>
          <strong>{vehicle.name}</strong>
        </div>
        <div className="miniStat">
          <span>Confianza</span>
          <strong>{vehicle.confidence}</strong>
        </div>
      </div>

      {isTracking ? (
        <button className="primaryButton dangerButton" onClick={() => void stopTrip()} type="button">
          Detener viaje
        </button>
      ) : (
        <button className="primaryButton" onClick={() => void startTrip()} type="button">
          Arrancar viaje
        </button>
      )}
    </>
  );
}
