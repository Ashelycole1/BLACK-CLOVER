shader_type sky;
render_mode use_quarter_res_pass;
// Painted gradient, banded clouds and a low sun. "clear" goes 0 (mist) to 1 (morning).
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform float clear = 1.0;
uniform vec3 top : source_color = vec3(0.36, 0.60, 0.74);
uniform vec3 mid : source_color = vec3(0.70, 0.83, 0.83);
uniform vec3 low : source_color = vec3(0.98, 0.87, 0.68);
uniform vec3 mist_top : source_color = vec3(0.50, 0.57, 0.61);
uniform vec3 mist_low : source_color = vec3(0.66, 0.71, 0.72);
uniform vec3 sun_dir = vec3(-0.52, 0.42, 0.58);

void sky() {
	vec3 d = EYEDIR;
	float y = max(d.y, 0.0);
	vec3 day = mix(low, mid, smoothstep(0.0, 0.22, y));
	day = mix(day, top, smoothstep(0.18, 0.75, y));
	vec2 p = d.xz / (y + 0.22);
	float n = texture(noise, p * 0.11 + vec2(TIME * 0.0011, 0.0)).r * 0.6 + texture(noise, p * 0.27 + vec2(TIME * 0.0016, 0.0)).g * 0.4;
	float cl = smoothstep(0.50, 0.56, n);
	float cl2 = smoothstep(0.57, 0.63, n);
	float s = max(dot(d, normalize(sun_dir)), 0.0);
	vec3 cloud = mix(vec3(0.86, 0.86, 0.86), vec3(1.0, 0.95, 0.86), cl2);
	day = mix(day, cloud, cl * smoothstep(0.03, 0.22, y) * 0.85);
	day += vec3(1.0, 0.72, 0.40) * (pow(s, 9.0) * 0.28 + smoothstep(0.9972, 0.9982, s) * 0.9);
	vec3 fogged = mix(mist_low, mist_top, smoothstep(0.0, 0.6, y)) + (n - 0.5) * 0.10;
	COLOR = mix(fogged, day, clear);
}
