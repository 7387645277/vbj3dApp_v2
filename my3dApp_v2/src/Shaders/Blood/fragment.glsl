uniform float uRippleTime;
uniform vec2 uRippleCenter;
uniform float uRippleRadius;
uniform sampler2D uTexture;

varying vec2 atexcoord;

void main()
{

    vec2 dir = atexcoord - uRippleCenter;
    float dist = length(dir);

    float wave = sin(30.0 * dist - uRippleTime * 6.0);

    float mask = smoothstep(
        uRippleRadius,
        uRippleRadius - 0.05,
        dist
    );

    float fade = 1.0 - smoothstep(1.5,2.0,uRippleTime);

    float ripple = wave * mask * 0.02 * fade;

    vec2 distortedUv =
        atexcoord + normalize(dir) * ripple;

    gl_FragColor =
        texture2D(uTexture,distortedUv);
}
