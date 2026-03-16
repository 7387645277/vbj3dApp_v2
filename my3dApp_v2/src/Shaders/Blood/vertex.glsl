varying vec2 atexcoord;
void main() {
    atexcoord = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
}

        