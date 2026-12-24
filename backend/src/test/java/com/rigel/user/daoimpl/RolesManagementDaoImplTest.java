package com.rigel.user.daoimpl;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

import java.util.List;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import com.rigel.user.model.dto.MenuDto;

import jakarta.persistence.EntityManager;
import jakarta.persistence.TypedQuery;

@ExtendWith(MockitoExtension.class)
public class RolesManagementDaoImplTest {

    @Mock
    private EntityManager entityManager;

    @Mock
    private TypedQuery<Object[]> typedQuery;

    private RolesManagementDaoImpl dao;

    @BeforeEach
    void setUp() {
        dao = new RolesManagementDaoImpl();
        ReflectionTestUtils.setField(dao, "entityManager", entityManager);
    }

    @Test
    void getMenus_nonAdminRole_projectsTabFirstAndBuildsHierarchyWithoutClassCastException() {
        when(entityManager.createQuery(anyString(), eq(Object[].class))).thenReturn(typedQuery);
        when(typedQuery.setParameter(anyString(), any())).thenReturn(typedQuery);

        Object[] rootRow = new Object[] { "dashboard", "Dashboard", "/dashboard", "home", null, 1L };
        Object[] childRow = new Object[] { "inventory", "Inventory", "/inventory", "box", "reports", 2L };
        when(typedQuery.getResultList()).thenReturn(List.of(rootRow, childRow));

        List<MenuDto> menus = dao.getMenus(List.of(1, 2), 2L, 10L, "BRT00101");

        ArgumentCaptor<String> jpqlCaptor = ArgumentCaptor.forClass(String.class);
        verify(entityManager).createQuery(jpqlCaptor.capture(), eq(Object[].class));
        String jpql = jpqlCaptor.getValue().trim();
        assertTrue(jpql.startsWith("SELECT DISTINCT p.tab,"),
                "Expected non-admin query to select p.tab first, got: " + jpql);
        assertFalse(jpql.contains("SELECT p.id,"), "Must not project p.id as row[0]");

        assertEquals(2, menus.size());
        assertEquals("dashboard", menus.get(0).getTab());
        assertEquals("Dashboard", menus.get(0).getLabel());
        assertEquals("reports", menus.get(1).getTab());
        assertEquals(1, menus.get(1).getChildren().size());
        assertEquals("inventory", menus.get(1).getChildren().get(0).getTab());
    }

    @Test
    void getMenus_adminWithEmptyIds_returnsEmptyWithoutQuery() {
        List<MenuDto> menus = dao.getMenus(List.of(), 1L, 10L, "BRT00101");
        assertTrue(menus.isEmpty());
        verifyNoInteractions(entityManager);
    }
}
