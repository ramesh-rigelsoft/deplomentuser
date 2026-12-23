package com.rigel.user.model.dto;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.ToString;

@Setter
@Getter
@Builder
//@ToString
@AllArgsConstructor
@NoArgsConstructor
public class MenuDto {
    private Integer id;
	private String tab;
	private String label;
	private String path;
	private String icon;
	private List<MenuDto> children;

}
