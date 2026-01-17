class HarrisCornerDetector {
    constructor() {
        this.originalCanvas = document.getElementById('originalCanvas');
        this.sobelXCanvas = document.getElementById('sobelXCanvas');
        this.sobelYCanvas = document.getElementById('sobelYCanvas');
        this.scatterCanvas = document.getElementById('scatterCanvas');
        this.ellipseCanvas = document.getElementById('ellipseCanvas');
        this.harrisCanvas = document.getElementById('harrisCanvas');
        this.resultCanvas = document.getElementById('resultCanvas');

        this.originalCtx = this.originalCanvas.getContext('2d');
        this.sobelXCtx = this.sobelXCanvas.getContext('2d');
        this.sobelYCtx = this.sobelYCanvas.getContext('2d');
        this.scatterCtx = this.scatterCanvas.getContext('2d');
        this.ellipseCtx = this.ellipseCanvas.getContext('2d');
        this.harrisCtx = this.harrisCanvas.getContext('2d');
        this.resultCtx = this.resultCanvas.getContext('2d');

        this.windowSize = 5;
        this.k = 0.04;
        this.threshold = 50;

        this.shapes = [];
        this.draggedShape = null;
        this.dragOffset = { x: 0, y: 0 };
        this.uploadedImage = null;

        this.initializeControls();
        this.initializeMouseEvents();
        this.clearAll();
    }

    initializeControls() {
        document.getElementById('addRect').addEventListener('click', () => this.addRectangle());
        document.getElementById('addSquare').addEventListener('click', () => this.addSquare());
        document.getElementById('addL').addEventListener('click', () => this.addLShape());
        document.getElementById('clear').addEventListener('click', () => this.clearAll());
        document.getElementById('imageUpload').addEventListener('change', (e) => this.handleImageUpload(e));
        document.getElementById('detect').addEventListener('click', () => this.detectCorners());

        document.getElementById('windowSize').addEventListener('input', (e) => {
            this.windowSize = parseInt(e.target.value);
            document.getElementById('windowSizeValue').textContent = this.windowSize;
        });

        document.getElementById('kValue').addEventListener('input', (e) => {
            this.k = parseFloat(e.target.value);
            document.getElementById('kValueDisplay').textContent = this.k.toFixed(2);
        });

        document.getElementById('threshold').addEventListener('input', (e) => {
            this.threshold = parseInt(e.target.value);
            document.getElementById('thresholdValue').textContent = this.threshold;
        });
    }

    initializeMouseEvents() {
        this.originalCanvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        this.originalCanvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.originalCanvas.addEventListener('mouseup', (e) => this.handleMouseUp(e));
        this.originalCanvas.addEventListener('mouseleave', (e) => this.handleMouseUp(e));
        this.originalCanvas.style.cursor = 'default';
    }

    getMousePos(e) {
        const rect = this.originalCanvas.getBoundingClientRect();
        const scaleX = this.originalCanvas.width / rect.width;
        const scaleY = this.originalCanvas.height / rect.height;
        return {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY
        };
    }

    isPointInShape(x, y, shape) {
        if (shape.type === 'rectangle' || shape.type === 'square') {
            return x >= shape.x && x <= shape.x + shape.width &&
                   y >= shape.y && y <= shape.y + shape.height;
        } else if (shape.type === 'lshape') {
            const inVertical = x >= shape.x && x <= shape.x + shape.parts[0].width &&
                             y >= shape.y && y <= shape.y + shape.parts[0].height;
            const inHorizontal = x >= shape.x && x <= shape.x + shape.parts[1].width &&
                               y >= shape.y + shape.parts[1].y && 
                               y <= shape.y + shape.parts[1].y + shape.parts[1].height;
            return inVertical || inHorizontal;
        }
        return false;
    }

    clearAll() {
        this.uploadedImage = null;
        
        const contexts = [
            this.originalCtx, this.sobelXCtx, this.sobelYCtx,
            this.scatterCtx, this.ellipseCtx, this.harrisCtx, this.resultCtx
        ];
        
        contexts.forEach(ctx => {
            ctx.fillStyle = 'white';
            ctx.fillRect(0, 0, 400, 400);
        });

        document.getElementById('eigenInfo').textContent = '';
        document.getElementById('cornerInfo').textContent = '';
    }

    handleImageUpload(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                this.uploadedImage = img;
                this.shapes = []; // Clear shapes when image is loaded
                this.redrawCanvas();
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file)
        document.getElementById('cornerInfo').textContent = '';
    }

    addRectangle() {
        this.shapes.push({
            type: 'rectangle',
            x: 100,
            y: 150,
            width: 200,
            height: 100
        });
        this.redrawCanvas();
    }

    addSquare() {
        this.shapes.push({
            type: 'square',
            x: 150,
            y: 150,
            width: 100,
            height: 100
        });
        this.redrawCanvas();
    }

    addLShape() {
        this.shapes.push({
            type: 'lshape',
            x: 100,
            y: 100,
            parts: [
                { width: 60, height: 200 },
                { y: 140, width: 200, height: 60 }
            ]
        });
        this.redrawCanvas();
    }

    handleMouseDown(e) {
        const pos = this.getMousePos(e);
        
        // Check shapes in reverse order (top to bottom)
        for (let i = this.shapes.length - 1; i >= 0; i--) {
            if (this.isPointInShape(pos.x, pos.y, this.shapes[i])) {
                this.draggedShape = this.shapes[i];
                this.dragOffset = {
                    x: pos.x - this.draggedShape.x,
                    y: pos.y - this.draggedShape.y
                };
                this.originalCanvas.style.cursor = 'grabbing';
                break;
            }
        }
    }

handleMouseMove(e) {
    const pos = this.getMousePos(e);
    
    if (this.draggedShape) {
        this.draggedShape.x = pos.x - this.dragOffset.x;
        this.draggedShape.y = pos.y - this.dragOffset.y;
        this.redrawCanvas();
    } else {
        // Update cursor based on hover
        let hovering = false;
        for (let i = this.shapes.length - 1; i >= 0; i--) {
            if (this.isPointInShape(pos.x, pos.y, this.shapes[i])) {
                hovering = true;
                break;
            }
        }
        this.originalCanvas.style.cursor = hovering ? 'grab' : 'default';
    }
}

handleMouseUp(e) {
    this.draggedShape = null;
    this.originalCanvas.style.cursor = 'default';
    
    const pos = this.getMousePos(e);
    for (let i = this.shapes.length - 1; i >= 0; i--) {
        if (this.isPointInShape(pos.x, pos.y, this.shapes[i])) {
            this.originalCanvas.style.cursor = 'grab';
            break;
        }
    }
}

    redrawCanvas() {
        this.originalCtx.fillStyle = 'white';
        this.originalCtx.fillRect(0, 0, 400, 400);

        // Draw uploaded image if present
        if (this.uploadedImage) {
            const canvas = this.originalCanvas;
            const hRatio = canvas.width / this.uploadedImage.width;
            const vRatio = canvas.height / this.uploadedImage.height;
            const ratio = Math.min(hRatio, vRatio);
            const centerShift_x = (canvas.width - this.uploadedImage.width * ratio) / 2;
            const centerShift_y = (canvas.height - this.uploadedImage.height * ratio) / 2;
            
            this.originalCtx.drawImage(
                this.uploadedImage,
                0, 0, this.uploadedImage.width, this.uploadedImage.height,
                centerShift_x, centerShift_y, this.uploadedImage.width * ratio, this.uploadedImage.height * ratio
            );
        }
        
        this.originalCtx.fillStyle = 'black';
        this.shapes.forEach(shape => {
            if (shape.type === 'rectangle' || shape.type === 'square') {
                this.originalCtx.fillRect(shape.x, shape.y, shape.width, shape.height);
            } else if (shape.type === 'lshape') {
                this.originalCtx.fillRect(shape.x, shape.y, shape.parts[0].width, shape.parts[0].height);
                this.originalCtx.fillRect(shape.x, shape.y + shape.parts[1].y, 
                                        shape.parts[1].width, shape.parts[1].height);
            }
        });
    }

    getImageData() {
        return this.originalCtx.getImageData(0, 0, 400, 400);
    }

    toGrayscale(imageData) {
        const data = imageData.data;
        const gray = new Float32Array(400 * 400);
        
        for (let i = 0; i < data.length; i += 4) {
            const idx = i / 4;
            gray[idx] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        }
        
        return gray;
    }

    applySobel(gray, width, height) {
        const sobelX = [
            [-1, 0, 1],
            [-2, 0, 2],
            [-1, 0, 1]
        ];
        
        const sobelY = [
            [-1, -2, -1],
            [0, 0, 0],
            [1, 2, 1]
        ];

        const Ix = new Float32Array(width * height);
        const Iy = new Float32Array(width * height);

        for (let y = 1; y < height - 1; y++) {
            for (let x = 1; x < width - 1; x++) {
                let gx = 0, gy = 0;
                
                for (let ky = -1; ky <= 1; ky++) {
                    for (let kx = -1; kx <= 1; kx++) {
                        const idx = (y + ky) * width + (x + kx);
                        gx += gray[idx] * sobelX[ky + 1][kx + 1];
                        gy += gray[idx] * sobelY[ky + 1][kx + 1];
                    }
                }
                
                const idx = y * width + x;
                Ix[idx] = gx;
                Iy[idx] = gy;
            }
        }

        return { Ix, Iy };
    }

    visualizeGradient(gradient, canvas, ctx) {
        const imageData = ctx.createImageData(400, 400);
        const data = imageData.data;
        
        // Find min and max for normalization
        let min = Infinity, max = -Infinity;
        for (let i = 0; i < gradient.length; i++) {
            if (gradient[i] < min) min = gradient[i];
            if (gradient[i] > max) max = gradient[i];
        }
        
        const range = max - min;
        
        for (let i = 0; i < gradient.length; i++) {
            const normalized = range > 0 ? ((gradient[i] - min) / range) * 255 : 128;
            data[i * 4] = normalized;
            data[i * 4 + 1] = normalized;
            data[i * 4 + 2] = normalized;
            data[i * 4 + 3] = 255;
        }
        
        ctx.putImageData(imageData, 0, 0);
    }

    visualizeScatterPlot(Ix, Iy) {
        this.scatterCtx.fillStyle = 'white';
        this.scatterCtx.fillRect(0, 0, 400, 400);
        
        // Draw axes
        this.scatterCtx.strokeStyle = '#ccc';
        this.scatterCtx.lineWidth = 2;
        this.scatterCtx.beginPath();
        this.scatterCtx.moveTo(200, 0);
        this.scatterCtx.lineTo(200, 400);
        this.scatterCtx.moveTo(0, 200);
        this.scatterCtx.lineTo(400, 200);
        this.scatterCtx.stroke();

        // Sample and plot gradients
        const sampleRate = 2;
        this.scatterCtx.fillStyle = 'rgba(102, 126, 234, 0.7)';
        for (let i = 0; i < Ix.length; i += sampleRate) {
            if (Math.abs(Ix[i]) > 1 || Math.abs(Iy[i]) > 1) {
                const x = 200 + Ix[i] / 2;
                const y = 200 - Iy[i] / 2;
                
                if (x >= 0 && x < 400 && y >= 0 && y < 400) {
                    this.scatterCtx.beginPath();
                    this.scatterCtx.arc(x, y, 2, 0, 2 * Math.PI);
                    this.scatterCtx.fill();
                }
            }
        }
    }

    computeStructureTensor(Ix, Iy, x, y, width, height) {
        const halfWindow = Math.floor(this.windowSize / 2);
        let Ixx = 0, Iyy = 0, Ixy = 0;

        for (let wy = -halfWindow; wy <= halfWindow; wy++) {
            for (let wx = -halfWindow; wx <= halfWindow; wx++) {
                const nx = x + wx;
                const ny = y + wy;
                
                if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
                    const idx = ny * width + nx;
                    Ixx += Ix[idx] * Ix[idx];
                    Iyy += Iy[idx] * Iy[idx];
                    Ixy += Ix[idx] * Iy[idx];
                }
            }
        }

        return { Ixx, Iyy, Ixy };
    }

    visualizeEllipse(Ix, Iy) {
        this.ellipseCtx.fillStyle = 'white';
        this.ellipseCtx.fillRect(0, 0, 400, 400);
        
        // Draw axes
        this.ellipseCtx.strokeStyle = '#ccc';
        this.ellipseCtx.lineWidth = 2;
        this.ellipseCtx.beginPath();
        this.ellipseCtx.moveTo(200, 0);
        this.ellipseCtx.lineTo(200, 400);
        this.ellipseCtx.moveTo(0, 200);
        this.ellipseCtx.lineTo(400, 200);
        this.ellipseCtx.stroke();

        // Compute structure tensor for center region
        const centerX = 200;
        const centerY = 200;
        
        // Sample around the center
        let Ixx = 0, Iyy = 0, Ixy = 0, count = 0;
        
        for (let y = centerY - 50; y < centerY + 50; y++) {
            for (let x = centerX - 50; x < centerX + 50; x++) {
                if (x >= 0 && x < 400 && y >= 0 && y < 400) {
                    const idx = y * 400 + x;
                    if (Math.abs(Ix[idx]) > 1 || Math.abs(Iy[idx]) > 1) {
                        Ixx += Ix[idx] * Ix[idx];
                        Iyy += Iy[idx] * Iy[idx];
                        Ixy += Ix[idx] * Iy[idx];
                        count++;
                    }
                }
            }
        }

        if (count > 0) {
            Ixx /= count;
            Iyy /= count;
            Ixy /= count;

            // Compute eigenvalues
            const trace = Ixx + Iyy;
            const det = Ixx * Iyy - Ixy * Ixy;
            const lambda1 = trace / 2 + Math.sqrt(trace * trace / 4 - det);
            const lambda2 = trace / 2 - Math.sqrt(trace * trace / 4 - det);

            // Compute eigenvector for major axis
            let angle = 0;
            if (Math.abs(Ixy) > 0.001) {
                angle = Math.atan2(lambda1 - Ixx, Ixy);
            }

            // Draw ellipse
            const scale = 0.1;
            const a = Math.sqrt(Math.abs(lambda1)) * scale;
            const b = Math.sqrt(Math.abs(lambda2)) * scale;

            this.ellipseCtx.save();
            this.ellipseCtx.translate(200, 200);
            this.ellipseCtx.rotate(angle);
            this.ellipseCtx.strokeStyle = 'rgba(118, 75, 162, 0.8)';
            this.ellipseCtx.lineWidth = 3;
            this.ellipseCtx.beginPath();
            this.ellipseCtx.ellipse(0, 0, a, b, 0, 0, 2 * Math.PI);
            this.ellipseCtx.stroke();
            
            // Draw eigenvectors
            this.ellipseCtx.strokeStyle = 'red';
            this.ellipseCtx.lineWidth = 2;
            this.ellipseCtx.beginPath();
            this.ellipseCtx.moveTo(-a, 0);
            this.ellipseCtx.lineTo(a, 0);
            this.ellipseCtx.stroke();
            
            this.ellipseCtx.strokeStyle = 'blue';
            this.ellipseCtx.beginPath();
            this.ellipseCtx.moveTo(0, -b);
            this.ellipseCtx.lineTo(0, b);
            this.ellipseCtx.stroke();
            
            this.ellipseCtx.restore();

            // Display eigenvalue info
            const eigenInfo = document.getElementById('eigenInfo');
            eigenInfo.innerHTML = `
                <strong>Eigenvalues:</strong><br>
                λ₁ (major): ${lambda1.toFixed(2)}<br>
                λ₂ (minor): ${lambda2.toFixed(2)}<br>
                <strong>Interpretation:</strong><br>
                ${this.interpretEigenvalues(lambda1, lambda2)}
            `;
        }
    }

    interpretEigenvalues(lambda1, lambda2) {
        const ratio = lambda2 / lambda1;
        const threshold = 0.1;
        
        if (lambda1 < 100 && lambda2 < 100) {
            return "Flat region (no edges)";
        } else if (ratio < threshold) {
            return "Edge (λ₁ >> λ₂)";
        } else if (ratio > 0.5) {
            return "Corner (λ₁ ≈ λ₂, both large)";
        } else {
            return "Weak edge";
        }
    }

    computeHarrisResponse(Ix, Iy, width, height) {
        const response = new Float32Array(width * height);

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                const { Ixx, Iyy, Ixy } = this.computeStructureTensor(Ix, Iy, x, y, width, height);
                
                const det = Ixx * Iyy - Ixy * Ixy;
                const trace = Ixx + Iyy;
                
                // Harris corner response: R = det(M) - k * trace(M)²
                response[y * width + x] = det - this.k * trace * trace;
            }
        }

        return response;
    }

    visualizeHarrisResponse(response) {
        const imageData = this.harrisCtx.createImageData(400, 400);
        const data = imageData.data;
        
        // Find min and max
        let min = Infinity, max = -Infinity;
        for (let i = 0; i < response.length; i++) {
            if (response[i] < min) min = response[i];
            if (response[i] > max) max = response[i];
        }
        
        const range = max - min;
        
        for (let i = 0; i < response.length; i++) {
            let value = 0;
            if (range > 0) {
                value = ((response[i] - min) / range) * 255;
            }
            
            // Color map: blue (negative) -> white (zero) -> red (positive)
            if (response[i] > 0) {
                data[i * 4] = 255;
                data[i * 4 + 1] = 255 - value;
                data[i * 4 + 2] = 255 - value;
            } else {
                data[i * 4] = 255 + value;
                data[i * 4 + 1] = 255 + value;
                data[i * 4 + 2] = 255;
            }
            data[i * 4 + 3] = 255;
        }
        
        this.harrisCtx.putImageData(imageData, 0, 0);
    }

    detectCornersFromResponse(response, width, height) {
        const corners = [];
        const maxResponses = [];
        
        // Find local maxima
        for (let y = 1; y < height - 1; y++) {
            for (let x = 1; x < width - 1; x++) {
                const idx = y * width + x;
                const value = response[idx];
                
                if (value > this.threshold) {
                    // Check if it's a local maximum
                    let isMax = true;
                    for (let dy = -1; dy <= 1; dy++) {
                        for (let dx = -1; dx <= 1; dx++) {
                            if (dx === 0 && dy === 0) continue;
                            const nidx = (y + dy) * width + (x + dx);
                            if (response[nidx] > value) {
                                isMax = false;
                                break;
                            }
                        }
                        if (!isMax) break;
                    }
                    
                    if (isMax) {
                        corners.push({ x, y, value });
                        maxResponses.push(value);
                    }
                }
            }
        }
        
        return corners;
    }

    visualizeCorners(corners) {
        // Copy original image
        const imageData = this.originalCtx.getImageData(0, 0, 400, 400);
        this.resultCtx.putImageData(imageData, 0, 0);
        
        // Draw corners
        this.resultCtx.strokeStyle = 'red';
        this.resultCtx.fillStyle = 'rgba(255, 0, 0, 0.3)';
        this.resultCtx.lineWidth = 2;
        
        corners.forEach(corner => {
            this.resultCtx.beginPath();
            this.resultCtx.arc(corner.x, corner.y, 8, 0, 2 * Math.PI);
            this.resultCtx.stroke();
            this.resultCtx.fill();
            
            // Draw crosshair
            this.resultCtx.beginPath();
            this.resultCtx.moveTo(corner.x - 12, corner.y);
            this.resultCtx.lineTo(corner.x + 12, corner.y);
            this.resultCtx.moveTo(corner.x, corner.y - 12);
            this.resultCtx.lineTo(corner.x, corner.y + 12);
            this.resultCtx.stroke();
        });

        // Display corner info
        const cornerInfo = document.getElementById('cornerInfo');
        cornerInfo.innerHTML = `
            <strong>Detected ${corners.length} corners</strong><br>
            ${corners.slice(0, 5).map(c => 
                `(${c.x}, ${c.y}) - R: ${c.value.toFixed(0)}`
            ).join('<br>')}
            ${corners.length > 5 ? '<br>...' : ''}
        `;
    }

    detectCorners() {
        // Step 1: Get grayscale image
        const imageData = this.getImageData();
        const gray = this.toGrayscale(imageData);

        // Step 2: Apply Sobel operator
        const { Ix, Iy } = this.applySobel(gray, 400, 400);
        
        // Step 3: Visualize gradients
        this.visualizeGradient(Ix, this.sobelXCanvas, this.sobelXCtx);
        this.visualizeGradient(Iy, this.sobelYCanvas, this.sobelYCtx);

        // Step 4: Visualize scatter plot
        this.visualizeScatterPlot(Ix, Iy);

        // Step 5: Visualize ellipse fitting
        this.visualizeEllipse(Ix, Iy);

        // Step 6: Compute Harris response
        const response = this.computeHarrisResponse(Ix, Iy, 400, 400);
        this.visualizeHarrisResponse(response);

        // Step 7: Detect and visualize corners
        const corners = this.detectCornersFromResponse(response, 400, 400);
        this.visualizeCorners(corners);
    }
}

// Initialize the detector when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new HarrisCornerDetector();
});
