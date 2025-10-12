import * as THREE from 'three';

// --- Math Helpers for Collision ---

// Helper function to find the closest point on a line segment to a given point.
function closestPointOnSegment(point, segStart, segEnd) {
    const segmentVector = new THREE.Vector3().subVectors(segEnd, segStart);
    const l2 = segmentVector.lengthSq();
    if (l2 === 0) return segStart.clone();

    const t = Math.max(0, Math.min(1, new THREE.Vector3().subVectors(point, segStart).dot(segmentVector) / l2));
    return segStart.clone().add(segmentVector.multiplyScalar(t));
}

// Calculates the shortest distance between two line segments.
function distanceSegmentSegment(s1p1, s1p2, s2p1, s2p2) {
    const u = s1p2.clone().sub(s1p1);
    const v = s2p2.clone().sub(s2p1);
    const w = s1p1.clone().sub(s2p1);

    const a = u.dot(u); // Always >= 0
    const b = u.dot(v);
    const c = v.dot(v); // Always >= 0
    const d = u.dot(w);
    const e = v.dot(w);
    const D = a * c - b * b; // Always >= 0

    let sc, sN, sD = D;
    let tc, tN, tD = D;

    // Compute the line parameters of the two closest points
    if (D < 1e-7) { // The lines are almost parallel
        sN = 0.0; // Force using point P0 on segment S1
        sD = 1.0;
        tN = e;
        tD = c;
    } else {
        sN = (b * e - c * d);
        tN = (a * e - b * d);
        if (sN < 0.0) {
            sN = 0.0;
            tN = e;
            tD = c;
        } else if (sN > sD) {
            sN = sD;
            tN = e + b;
            tD = c;
        }
    }

    if (tN < 0.0) {
        tN = 0.0;
        if (-d < 0.0) sN = 0.0;
        else if (-d > a) sN = sD;
        else {
            sN = -d;
            sD = a;
        }
    } else if (tN > tD) {
        tN = tD;
        if ((-d + b) < 0.0) sN = 0;
        else if ((-d + b) > a) sN = sD;
        else {
            sN = (-d + b);
            sD = a;
        }
    }

    sc = (Math.abs(sN) < 1e-7 ? 0.0 : sN / sD);
    tc = (Math.abs(tN) < 1e-7 ? 0.0 : tN / tD);

    const dP = w.clone().add(u.multiplyScalar(sc)).sub(v.multiplyScalar(tc));
    return dP.length();
}


// --- Collision Manager ---

export class CollisionManager {
    constructor(rootBone) {
        this.rootBone = rootBone;
        this.colliders = [];
        this.collisionPairs = [];

        this.buildColliders();
        this.defineCollisionPairs();
    }

    buildColliders() {
        // Define capsules for major body parts.
        const bodyParts = {
            torso: { start: 'hips', end: 'neck' },
            head: { start: 'neck', end: 'head' },
            upperArmL: { start: 'left_shoulder', end: 'left_elbow' },
            forearmL: { start: 'left_elbow', end: 'left_wrist' },
            upperArmR: { start: 'right_shoulder', end: 'right_elbow' },
            forearmR: { start: 'right_elbow', end: 'right_wrist' },
            thighL: { start: 'left_hip', end: 'left_knee' },
            lowerLegL: { start: 'left_knee', end: 'left_ankle' },
            thighR: { start: 'right_hip', end: 'right_knee' },
            lowerLegR: { start: 'right_knee', end: 'right_ankle' },
        };

        for (const [name, part] of Object.entries(bodyParts)) {
            const startBone = this.rootBone.getObjectByName(part.start);
            const endBone = this.rootBone.getObjectByName(part.end);

            if (startBone && endBone) {
                // The capsule radius is the average of the start and end bones' mesh radii.
                const radius = (startBone.userData.meshRadius + endBone.userData.meshRadius) / 2;
                this.colliders.push({
                    name,
                    startBone,
                    endBone,
                    radius
                });
            }
        }
    }

    defineCollisionPairs() {
        // Define which colliders should check against which other colliders.
        const pairs = [
            // Arms vs Torso
            ['upperArmL', 'torso'], ['forearmL', 'torso'],
            ['upperArmR', 'torso'], ['forearmR', 'torso'],
            // Legs vs Torso/Head
            ['thighL', 'torso'], ['thighR', 'torso'],
            ['thighL', 'head'], ['thighR', 'head'],
            // Arm self-collision
            ['forearmL', 'upperArmR'], ['forearmR', 'upperArmL'],
        ];

        for (const [nameA, nameB] of pairs) {
            const colliderA = this.colliders.find(c => c.name === nameA);
            const colliderB = this.colliders.find(c => c.name === nameB);
            if (colliderA && colliderB) {
                this.collisionPairs.push({ a: colliderA, b: colliderB });
            }
        }
    }

    update() {
        if (!this.rootBone.visible) return;

        // Update world positions for all colliders
        const worldPos = {
            start: new THREE.Vector3(),
            end: new THREE.Vector3()
        };
    }
}